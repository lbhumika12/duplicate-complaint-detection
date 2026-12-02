import os
os.environ["TOKENIZERS_PARALLELISM"] = "false"
from sentence_transformers import SentenceTransformer
from transformers import pipeline
from langdetect import detect
from deep_translator import GoogleTranslator
import torch

_embedding_model = None
_classifier = None

def get_embedding_model():
    global _embedding_model
    if _embedding_model is None:
        _embedding_model = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')
    return _embedding_model

def get_classifier():
    global _classifier
    if _classifier is None:
        _classifier = pipeline(
            "zero-shot-classification",
            model="facebook/bart-large-mnli",
            device=0 if torch.cuda.is_available() else -1
        )
    return _classifier

SEVERITY_KEYWORDS = {
    4: ["fire","flood","death","accident","collapse","emergency",
        "అగ్ని","వరద","మరణం","ప్రమాదం","आग","बाढ़","मौत","हादसा"],
    3: ["broken","dangerous","leak","electric","injury",
        "ప్రమాదకరం","విద్యుత్","खतरनाक","बिजली","टूटा"],
    2: ["damaged","smell","blocked","noise",
        "వాసన","మూసుకుపోయింది","गंदा","बंद","शोर"],
    1: ["minor","small","request","suggestion",
        "చిన్న","సూచన","छोटा","सुझाव"]
}

SEVERITY_LABELS = [
    "critical emergency life threatening",
    "high severity dangerous situation",
    "medium severity inconvenient problem",
    "low severity minor issue"
]

def detect_severity_keywords(text: str) -> int:
    text_lower = text.lower()
    for score in [4, 3, 2, 1]:
        if any(k in text_lower for k in SEVERITY_KEYWORDS[score]):
            return score
    return 0

def process_complaint(text: str) -> dict:
    # Step 1 — detect language
    try:
        lang = detect(text)
    except:
        lang = "en"

    # Step 2 — translate to English for classification
    try:
        if lang != "en":
            translated = GoogleTranslator(
                source="auto", target="en"
            ).translate(text)
        else:
            translated = text
    except:
        translated = text

    # Step 3 — generate multilingual embedding
    try:
        embedding = get_embedding_model().encode(text).tolist()
    except:
        embedding = None

    # Step 4 — severity (keyword first, ML fallback)
    severity = detect_severity_keywords(translated)
    if severity == 0:
        try:
            result = classifier(
                translated,
                candidate_labels=SEVERITY_LABELS,
                multi_label=False
            )
            top = result["labels"][0]
            if "critical" in top:   severity = 4
            elif "high" in top:     severity = 3
            elif "medium" in top:   severity = 2
            else:                   severity = 1
        except:
            severity = 1

    return {
        "language":        lang,
        "translated_text": translated,
        "embedding":       embedding,
        "severity":        severity
    }