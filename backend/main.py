from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
import models
from routes import auth_routes, complaint_routes, admin_routes

# Create tables
Base.metadata.create_all(bind=engine)

# Create app
app = FastAPI(title="Fake Complaint Detection System")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# Routes
app.include_router(auth_routes.router)
app.include_router(complaint_routes.router)
app.include_router(admin_routes.router)

@app.get("/")
def root():
    return {"status": "running"}