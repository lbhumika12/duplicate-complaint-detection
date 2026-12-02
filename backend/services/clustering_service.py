import numpy as np
from sqlalchemy.orm import Session
from sklearn.cluster import DBSCAN
from sklearn.metrics.pairwise import cosine_similarity
from services.fake_detector import compute_fake_score
import models

SIMILARITY_THRESHOLD = 0.75  # complaints above this are considered same

def run_clustering(db: Session):
    complaints = db.query(models.Complaint).filter(
        models.Complaint.is_fake == False,
        models.Complaint.latitude != None
    ).all()

    if len(complaints) < 2:
        print("Not enough complaints to cluster")
        return

    coords = np.array([[c.latitude, c.longitude] for c in complaints])

    geo_labels = DBSCAN(
        eps=0.1,
        min_samples=2,
        metric='haversine'
    ).fit_predict(np.radians(coords))

    # Assign geo cluster keys
    for idx, complaint in enumerate(complaints):
        label = int(geo_labels[idx])
        complaint.cluster_id = str(label) if label != -1 else None
    db.commit()

    cluster_ids = set(geo_labels) - {-1}
    print(f"Found {len(cluster_ids)} clusters from {len(complaints)} complaints")

    for cid in cluster_ids:
        cid_str = str(int(cid))
        members = [c for c, l in zip(complaints, geo_labels) if int(l) == int(cid)]
        if len(members) < 2:
            continue

        # Semantic deduplication — merge members with similar embeddings
        valid_emb = [
            (i, m) for i, m in enumerate(members)
            if m.embedding is not None and len(m.embedding) > 0
        ]
        avg_sim = 0.5
        if len(valid_emb) >= 2:
            try:
                emb_arr = np.array([e for _, e in [(i, m.embedding) for i, m in valid_emb]])
                sim_matrix = cosine_similarity(emb_arr)
                upper = sim_matrix[np.triu_indices(len(valid_emb), k=1)]
                avg_sim = float(np.mean(upper)) if len(upper) > 0 else 0.5

                # Mark duplicates — keep the first, mark rest as duplicates
                # Find which complaints are duplicates of the first one
                representative = set([0])  # index 0 is always kept
                for i in range(1, len(valid_emb)):
                    for j in range(i):
                        if sim_matrix[j][i] >= SIMILARITY_THRESHOLD:
                            _, dup_complaint = valid_emb[i]
                            dup_complaint.is_duplicate = True
                            break
                # Make sure representative is never marked duplicate
                valid_emb[0][1].is_duplicate = False
            except Exception as e:
                print(f"Semantic similarity failed: {e}")

        fake_result = compute_fake_score(members, avg_sim)

        db.query(models.Cluster).filter(
            models.Cluster.cluster_key == cid_str
        ).delete()
        db.flush()
        cluster = models.Cluster(cluster_key=cid_str)
        db.add(cluster)

        cluster.complaint_count = len(members)
        cluster.avg_severity    = float(np.mean([m.severity for m in members]))
        cluster.fake_score      = fake_result["fake_score"]
        cluster.is_suspicious   = fake_result["is_suspicious"]
        cluster.center_lat      = float(np.mean([m.latitude for m in members]))
        cluster.center_lon      = float(np.mean([m.longitude for m in members]))

        if fake_result["is_suspicious"]:
            for m in members:
                m.fake_score = fake_result["fake_score"]
                if fake_result["fake_score"] >= 80:
                    m.is_fake = True

    db.commit()
    print(f"Clustering complete — {len(cluster_ids)} clusters saved")