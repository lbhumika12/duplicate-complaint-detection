from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from database import get_db
from auth import get_current_user
import models
from datetime import datetime
from pydantic import BaseModel
import traceback

router = APIRouter(prefix="/complaints", tags=["complaints"])

class ComplaintCreate(BaseModel):
    title: str
    description: str
    category: str
    location_name: str
    latitude: float
    longitude: float

def run_clustering_bg(complaint_id):
    from database import SessionLocal
    db = SessionLocal()
    try:
        from services.clustering_service import run_clustering
        run_clustering(db)
    except Exception as e:
        print(f"Background clustering failed: {e}")
    finally:
        db.close()
@router.post("/")
def submit_complaint(
    body: ComplaintCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    language        = "en"
    translated_text = body.description
    embedding       = None
    severity        = 1

    try:
        from services.nlp_service import process_complaint
        nlp             = process_complaint(body.description)
        language        = nlp["language"]
        translated_text = nlp["translated_text"]
        embedding       = nlp["embedding"]
        severity        = nlp["severity"]
    except Exception as e:
        print(f"NLP failed (non-fatal): {e}")
        traceback.print_exc()

    try:
        complaint = models.Complaint(
            user_id         = current_user.id,
            title           = body.title,
            description     = body.description,
            category        = body.category,
            location_name   = body.location_name,
            latitude        = body.latitude,
            longitude       = body.longitude,
            language        = language,
            translated_text = translated_text,
            embedding       = embedding,
            severity        = severity
        )
        db.add(complaint)
        db.commit()
        db.refresh(complaint)
    except Exception as e:
        db.rollback()
        print(f"DB error: {e}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


    background_tasks.add_task(run_clustering_bg, complaint.id)

    return {
        "message": "Complaint submitted successfully",
        "complaint_id": str(complaint.id)
    }

@router.get("/my")
def get_my_complaints(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    complaints = db.query(models.Complaint)\
        .filter(models.Complaint.user_id == current_user.id)\
        .order_by(models.Complaint.created_at.desc())\
        .all()
    return [
        {
            "id":            str(c.id),
            "title":         c.title,
            "category":      c.category,
            "status":        c.status,
            "severity":      c.severity,
            "location_name": c.location_name,
            "created_at":    c.created_at,
            "updated_at":    c.updated_at,
            "is_fake":       c.is_fake
        } for c in complaints
    ]

# ← IMPORTANT: notifications MUST be before /{complaint_id}/track
@router.get("/notifications")
def get_notifications(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    notifs = db.query(models.Notification)\
        .filter(models.Notification.user_id == current_user.id)\
        .order_by(models.Notification.created_at.desc())\
        .limit(20).all()
    return [
        {
            "id":         str(n.id),
            "message":    n.message,
            "is_read":    n.is_read,
            "created_at": n.created_at
        } for n in notifs
    ]

@router.get("/{complaint_id}/track")
def track_complaint(
    complaint_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    c = db.query(models.Complaint).filter(
        models.Complaint.id == complaint_id,
        models.Complaint.user_id == current_user.id
    ).first()
    if not c:
        raise HTTPException(404, "Complaint not found")

    history = db.query(models.ComplaintHistory)\
        .filter(models.ComplaintHistory.complaint_id == complaint_id)\
        .order_by(models.ComplaintHistory.created_at)\
        .all()

    return {
        "id":            str(c.id),
        "title":         c.title,
        "description":   c.description,
        "status":        c.status,
        "severity":      c.severity,
        "language":      c.language,
        "location_name": c.location_name,
        "admin_notes":   c.admin_notes,
        "fake_score":    c.fake_score,
        "created_at":    c.created_at,
        "history": [
            {
                "old_status": h.old_status,
                "new_status": h.new_status,
                "note":       h.note,
                "at":         h.created_at
            } for h in history
        ]
    }