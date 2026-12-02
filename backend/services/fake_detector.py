# backend/services/fake_detector.py
from datetime import timedelta

def compute_fake_score(members: list, avg_similarity: float) -> dict:
    score = 0
    reasons = []

    user_ids = [str(m.user_id) for m in members]
    unique_ratio = len(set(user_ids)) / len(user_ids)
    if unique_ratio < 0.5:
        score += 30
        reasons.append("Many complaints from same users")

    if avg_similarity < 0.35:
        score += 20
        reasons.append("Low semantic similarity in geo cluster")

    timestamps = [m.created_at for m in members]
    time_span = max(timestamps) - min(timestamps)
    if time_span < timedelta(minutes=30) and len(members) >= 4:
        score += 25
        reasons.append("Sudden complaint spike in 30 minutes")

    max_severity = max(m.severity for m in members)
    if max_severity == 4 and len(members) < 3:
        score += 15
        reasons.append("Unverified critical complaint")

    return {
        "fake_score": min(score, 100),
        "is_suspicious": score >= 50,
        "reasons": reasons
    }