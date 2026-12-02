# backend/models.py
from sqlalchemy import Column, String, Float, Boolean, Integer, Text, DateTime, ForeignKey, ARRAY
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from database import Base
import uuid
from datetime import datetime

class User(Base):
    __tablename__ = "users"
    id            = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name          = Column(String(100), nullable=False)
    email         = Column(String(150), unique=True, nullable=True)
    phone         = Column(String(20), unique=True, nullable=True)
    password_hash = Column(Text, nullable=True)
    google_id     = Column(Text, unique=True, nullable=True)
    role          = Column(String(10), default="user")
    is_verified   = Column(Boolean, default=False)
    otp_code      = Column(String(6), nullable=True)
    otp_expires_at= Column(DateTime, nullable=True)
    created_at    = Column(DateTime, default=datetime.utcnow)
    complaints    = relationship("Complaint", back_populates="user")

class Complaint(Base):
    __tablename__ = "complaints"
    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id         = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    title           = Column(String(200), nullable=False)
    description     = Column(Text, nullable=False)
    category        = Column(String(50), nullable=False)
    language        = Column(String(10))
    translated_text = Column(Text)
    embedding       = Column(ARRAY(Float))
    location_name   = Column(String(200))
    latitude        = Column(Float, nullable=False)
    longitude       = Column(Float, nullable=False)
    severity        = Column(Integer, default=1)
    status          = Column(String(20), default="pending")
    fake_score      = Column(Integer, default=0)
    is_fake         = Column(Boolean, default=False)
    cluster_id  = Column(String(50), nullable=True)   # was: Column(Integer, nullable=True)
    admin_notes     = Column(Text)
    created_at      = Column(DateTime, default=datetime.utcnow)
    updated_at      = Column(DateTime, default=datetime.utcnow)
    user            = relationship("User", back_populates="complaints")
    history         = relationship("ComplaintHistory", back_populates="complaint")
    is_duplicate = Column(Boolean, default=False)

class ComplaintHistory(Base):
    __tablename__ = "complaint_history"
    id            = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    complaint_id  = Column(UUID(as_uuid=True), ForeignKey("complaints.id"))
    changed_by    = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    old_status    = Column(String(20))
    new_status    = Column(String(20))
    note          = Column(Text)
    created_at    = Column(DateTime, default=datetime.utcnow)
    complaint     = relationship("Complaint", back_populates="history")

class Notification(Base):
    __tablename__ = "notifications"
    id            = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id       = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    complaint_id  = Column(UUID(as_uuid=True), ForeignKey("complaints.id"))
    message       = Column(Text, nullable=False)
    is_read       = Column(Boolean, default=False)
    created_at    = Column(DateTime, default=datetime.utcnow)
class Cluster(Base):
    __tablename__ = "clusters"
    cluster_key      = Column(String(50), primary_key=True)   # e.g. "0", "1", "2"
    category         = Column(String(50))
    center_lat       = Column(Float)
    center_lon       = Column(Float)
    complaint_count  = Column(Integer)
    avg_severity     = Column(Float)
    fake_score       = Column(Integer)
    is_suspicious    = Column(Boolean, default=False)
    created_at       = Column(DateTime, default=datetime.utcnow)