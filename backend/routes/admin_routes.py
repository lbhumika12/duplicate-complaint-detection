# backend/routes/admin_routes.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from auth import require_admin
import models
from datetime import datetime
from pydantic import BaseModel

router = APIRouter(prefix="/admin", tags=["admin"])

class StatusUpdate(BaseModel):
    status: str
    note: str = ""

# Get all complaints with filters
@router.get("/complaints")
@router.get("/complaints")
def get_complaints(status: str = None, db: Session = Depends(get_db), admin=Depends(require_admin)):
    query = db.query(models.Complaint).filter(
        models.Complaint.is_duplicate == False
    )
    if status:
        if status == "fake":
            query = query.filter(models.Complaint.is_fake == True)
        else:
            query = query.filter(models.Complaint.status == status)
    complaints = query.order_by(models.Complaint.created_at.desc()).all()
    return [
        {
            "id":             str(c.id),
            "title":          c.title,
            "category":       c.category,
            "location_name":  c.location_name,
            "status":         c.status,
            "severity":       c.severity,
            "fake_score":     c.fake_score,
            "is_fake":        c.is_fake,
            "language":       c.language,
            "cluster_id":     c.cluster_id,
            "latitude":       c.latitude,
            "longitude":      c.longitude,
            "complaint_count": db.query(models.Complaint).filter(
                models.Complaint.cluster_id == c.cluster_id,
                models.Complaint.cluster_id != None
            ).count() if c.cluster_id else 1,
            "created_at":     c.created_at,
        } for c in complaints
    ]

# Update complaint status (creates history + notification)
@router.patch("/complaints/{complaint_id}/status")
def update_status(
    complaint_id: str,
    body: StatusUpdate,
    db: Session = Depends(get_db),
    admin=Depends(require_admin)
):
    valid = ["pending","in_review","in_progress","resolved","rejected","fake"]
    if body.status not in valid:
        raise HTTPException(400, f"Invalid status. Choose from: {valid}")

    c = db.query(models.Complaint).filter_by(id=complaint_id).first()
    if not c:
        raise HTTPException(404, "Complaint not found")

    old_status = c.status

    # Save history entry
    history = models.ComplaintHistory(
        complaint_id=c.id,
        changed_by=admin.id,
        old_status=old_status,
        new_status=body.status,
        note=body.note
    )
    db.add(history)

    # Update complaint
    c.status = body.status
    c.admin_notes = body.note
    c.updated_at = datetime.utcnow()
    if body.status == "fake":
        c.is_fake = True

    # Create notification for user
    msg = f"Your complaint '{c.title}' status changed to '{body.status}'."
    if body.note:
        msg += f" Note: {body.note}"
    notif = models.Notification(
        user_id=c.user_id,
        complaint_id=c.id,
        message=msg
    )
    db.add(notif)
    db.commit()

    return {"message": "Status updated", "new_status": body.status}

# Get all clusters
@router.get("/clusters")
def get_clusters(db: Session = Depends(get_db), admin=Depends(require_admin)):
    clusters = db.query(models.Cluster).order_by(
        models.Cluster.complaint_count.desc()
    ).all()
    return [
        {
            "cluster_key":     c.cluster_key,
            "complaint_count": c.complaint_count,
            "center_lat":      c.center_lat,
            "center_lon":      c.center_lon,
            "avg_severity":    c.avg_severity,
            "fake_score":      c.fake_score,
            "is_suspicious":   c.is_suspicious,
        } for c in clusters
    ]

# Get dashboard stats
@router.get("/stats")
def get_stats(db: Session = Depends(get_db), admin=Depends(require_admin)):
    base = db.query(models.Complaint).filter(models.Complaint.is_duplicate == False)
    return {
        "total":        base.count(),
        "pending":      base.filter(models.Complaint.status == "pending").count(),
        "in_review":    base.filter(models.Complaint.status == "in_review").count(),
        "in_progress":  base.filter(models.Complaint.status == "in_progress").count(),
        "resolved":     base.filter(models.Complaint.status == "resolved").count(),
        "rejected":     base.filter(models.Complaint.status == "rejected").count(),
        "fake_detected":base.filter(models.Complaint.is_fake == True).count(),
        "suspicious":   base.filter(models.Complaint.fake_score >= 50).count(),
    }
from fastapi.responses import StreamingResponse
import csv, io

@router.get("/complaints/export")
def export_complaints(
    db: Session = Depends(get_db),
    admin=Depends(require_admin)
):
    complaints = db.query(models.Complaint).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header row
    writer.writerow([
        'ID', 'Title', 'Category', 'Description',
        'Location', 'Latitude', 'Longitude',
        'Language', 'Severity', 'Status',
        'Fake Score', 'Is Fake', 'Created At'
    ])
    
    # Data rows
    for c in complaints:
        writer.writerow([
            str(c.id), c.title, c.category, c.description,
            c.location_name, c.latitude, c.longitude,
            c.language, c.severity, c.status,
            c.fake_score, c.is_fake, c.created_at
        ])
    
    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=complaints.csv"}
    )
@router.post("/complaints/{complaint_id}/flag-fake")
def flag_fake(
    complaint_id: str,
    db: Session = Depends(get_db),
    admin=Depends(require_admin)
):
    c = db.query(models.Complaint).filter_by(id=complaint_id).first()
    if not c:
        raise HTTPException(404, "Complaint not found")
    
    c.is_fake = True
    c.status = "fake"
    c.fake_score = 100

    history = models.ComplaintHistory(
        complaint_id = c.id,
        changed_by   = admin.id,
        old_status   = c.status,
        new_status   = "fake",
        note         = "Manually flagged as fake by admin"
    )
    db.add(history)

    notif = models.Notification(
        user_id      = c.user_id,
        complaint_id = c.id,
        message      = f"Your complaint '{c.title}' has been flagged as fake."
    )
    db.add(notif)
    db.commit()
    return {"message": "Complaint flagged as fake"}