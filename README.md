
# AI-Based Duplicate Complaint Detection System

An NLP-based system that detects duplicate and similar complaints using machine learning techniques. It helps reduce redundant complaints and improves complaint management.

## Features
- Detects duplicate and similar complaints.
- Preprocesses text using tokenization, stop-word removal, and stemming.
- Uses TF-IDF and SBERT for text representation.
- Calculates similarity using Cosine Similarity.
- Groups similar complaints using DBSCAN.
- Visualizes complaint locations using Leaflet.

## Tech Stack
- **Language:** Python
- **Frontend:** React.js
- **Backend:** FastAPI
- **Database:** PostgreSQL
- **NLP:** TF-IDF, SBERT
- **Algorithms:** Cosine Similarity, DBSCAN
- **Maps:** Leaflet

## How It Works
1. Users submit complaints.
2. The system preprocesses the complaint text.
3. TF-IDF and SBERT extract text features.
4. Cosine Similarity identifies similar complaints.
5. DBSCAN groups related complaints.
6. Results are displayed through the frontend.

## Future Enhancements
- Improve duplicate detection accuracy.
- Add complaint priority classification.
- Support multiple languages.

## Contributors
Developed as an academic project.
