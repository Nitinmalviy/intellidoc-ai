"""
IntelliDoc FastAPI REST API Layer
Run from backend/: uvicorn api:app --reload --port 8001
"""

import os
import sys
import django
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'intellidoc.settings')
django.setup()

from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import tempfile
import shutil

from documents.nlp_engine import (
    extract_text_ocr,
    summarize_text,
    extract_keywords,
    analyze_sentiment,
    classify_document,
    extract_entities,
    compute_text_stats,
    answer_question,
)

app = FastAPI(
    title="IntelliDoc API",
    description="AI-powered document intelligence REST API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class QARequest(BaseModel):
    context: str
    question: str


class TextRequest(BaseModel):
    text: str


@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "service": "IntelliDoc API", "version": "1.0.0"}


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok", "database": "django-sqlite"}


@app.post("/api/extract-text", tags=["OCR"])
async def extract_text_endpoint(file: UploadFile = File(...)):
    with tempfile.NamedTemporaryFile(delete=False, suffix=Path(file.filename or "file").suffix) as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = tmp.name

    try:
        text = extract_text_ocr(tmp_path)
        stats = compute_text_stats(text)
        return {"filename": file.filename, "text": text, "stats": stats}
    finally:
        os.unlink(tmp_path)


@app.post("/api/summarize", tags=["NLP"])
def summarize_endpoint(req: TextRequest):
    summary = summarize_text(req.text)
    return {"summary": summary, "original_length": len(req.text)}


@app.post("/api/keywords", tags=["NLP"])
def keywords_endpoint(req: TextRequest):
    keywords = extract_keywords(req.text)
    return {"keywords": keywords, "count": len(keywords)}


@app.post("/api/sentiment", tags=["NLP"])
def sentiment_endpoint(req: TextRequest):
    result = analyze_sentiment(req.text)
    return {"sentiment": result["label"], "score": result["score"]}


@app.post("/api/classify", tags=["NLP"])
def classify_endpoint(req: TextRequest):
    classification = classify_document(req.text)
    keywords = extract_keywords(req.text, top_n=8)
    return {"classification": classification, "keywords": keywords}


@app.post("/api/entities", tags=["NLP"])
def entities_endpoint(req: TextRequest):
    entities = extract_entities(req.text)
    return {"entities": entities, "count": len(entities)}


@app.post("/api/qa", tags=["NLP"])
def qa_endpoint(req: QARequest):
    answer = answer_question(req.context, req.question)
    return {"question": req.question, "answer": answer}


@app.post("/api/analyze", tags=["NLP"])
def full_analyze(req: TextRequest):
    stats = compute_text_stats(req.text)
    summary = summarize_text(req.text)
    keywords = extract_keywords(req.text)
    sentiment = analyze_sentiment(req.text)
    classification = classify_document(req.text)
    entities = extract_entities(req.text)

    return {
        "stats": stats,
        "summary": summary,
        "keywords": keywords,
        "sentiment": sentiment,
        "classification": classification,
        "entities": entities,
    }
