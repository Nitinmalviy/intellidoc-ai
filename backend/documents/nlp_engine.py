"""
IntelliDoc NLP & OCR Processing Engine
Uses: pytesseract, spacy, transformers, pandas, numpy, matplotlib, seaborn
"""

import os
import re
import json
import logging
from pathlib import Path
from collections import Counter

import numpy as np
import pandas as pd

logger = logging.getLogger(__name__)


# ─── OCR ──────────────────────────────────────────────────────────────────────

def extract_text_ocr(file_path: str) -> str:
    """
    Extract text from image or PDF using pytesseract + pdf2image.
    Falls back gracefully if libraries aren't installed.
    """
    file_path = str(file_path)
    ext = Path(file_path).suffix.lower()

    try:
        import pytesseract
        from PIL import Image

        if ext in ['.png', '.jpg', '.jpeg', '.bmp', '.tiff', '.webp']:
            img = Image.open(file_path)
            text = pytesseract.image_to_string(img, lang='eng')
            return text.strip()

        elif ext == '.pdf':
            try:
                from pdf2image import convert_from_path
                pages = convert_from_path(file_path, dpi=200)
                texts = [pytesseract.image_to_string(p, lang='eng') for p in pages]
                return '\n\n'.join(texts).strip()
            except ImportError:
                return _extract_pdf_text_fallback(file_path)

        elif ext in ['.txt']:
            with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                return f.read()

        else:
            return f"[Unsupported file type: {ext}]"

    except ImportError:
        logger.warning("pytesseract not installed, using fallback text extraction.")
        return _extract_text_fallback(file_path)


def _extract_pdf_text_fallback(file_path: str) -> str:
    """Extract text from PDF using PyPDF2 without OCR."""
    try:
        import PyPDF2
        text_parts = []
        with open(file_path, 'rb') as f:
            reader = PyPDF2.PdfReader(f)
            for page in reader.pages:
                text_parts.append(page.extract_text() or '')
        return '\n'.join(text_parts).strip()
    except Exception as e:
        return f"[Could not extract text: {e}]"


def _extract_text_fallback(file_path: str) -> str:
    """Simple fallback for .txt files."""
    try:
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            return f.read()
    except Exception:
        return "[Could not read file]"


# ─── TEXT STATS ───────────────────────────────────────────────────────────────

def compute_text_stats(text: str) -> dict:
    """Compute word count, sentence count, char count using pandas/numpy."""
    words = text.split()
    sentences = re.split(r'[.!?]+', text)
    sentences = [s.strip() for s in sentences if s.strip()]

    word_series = pd.Series(words)
    word_lengths = word_series.str.len()

    return {
        'word_count': len(words),
        'char_count': len(text),
        'sentence_count': len(sentences),
        'avg_word_length': float(np.mean(word_lengths)) if len(word_lengths) else 0,
        'unique_words': int(word_series.str.lower().nunique()),
        'avg_sentence_length': float(np.mean([len(s.split()) for s in sentences])) if sentences else 0,
    }


# ─── KEYWORD EXTRACTION ───────────────────────────────────────────────────────

def extract_keywords(text: str, top_n: int = 15) -> list:
    """
    Extract top keywords using TF-IDF-style scoring.
    Uses spaCy if available, else falls back to NLTK stopwords or manual list.
    """
    try:
        import spacy
        nlp = spacy.load('en_core_web_sm')
        doc = nlp(text[:100000])  # limit for performance
        keywords = [
            token.lemma_.lower()
            for token in doc
            if not token.is_stop
            and not token.is_punct
            and not token.is_space
            and token.pos_ in ('NOUN', 'PROPN', 'ADJ', 'VERB')
            and len(token.text) > 2
        ]
    except Exception:
        keywords = _simple_keyword_extract(text)

    # Frequency count using Counter + pandas
    freq = Counter(keywords)
    df = pd.DataFrame(freq.most_common(top_n), columns=['keyword', 'count'])
    return df['keyword'].tolist()


def _simple_keyword_extract(text: str) -> list:
    """Fallback keyword extraction without spaCy."""
    STOPWORDS = {
        'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
        'of', 'with', 'by', 'from', 'is', 'was', 'are', 'were', 'be', 'been',
        'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
        'should', 'may', 'might', 'it', 'its', 'this', 'that', 'these', 'those',
        'i', 'we', 'you', 'he', 'she', 'they', 'not', 'no', 'so', 'if', 'as',
    }
    words = re.findall(r'\b[a-zA-Z]{3,}\b', text.lower())
    filtered = [w for w in words if w not in STOPWORDS]
    return filtered


# ─── SUMMARIZATION ────────────────────────────────────────────────────────────

def summarize_text(text: str, max_sentences: int = 5) -> str:
    """
    Summarize using extractive method (TextRank-like TF-IDF scoring).
    Uses transformers if available for abstractive summary.
    """
    try:
        from transformers import pipeline
        summarizer = pipeline("summarization", model="sshleifer/distilbart-cnn-12-6")
        chunk = text[:1024]
        result = summarizer(chunk, max_length=150, min_length=40, do_sample=False)
        return result[0]['summary_text']
    except Exception:
        pass

    # Fallback: extractive summarization
    return _extractive_summarize(text, max_sentences)


def _extractive_summarize(text: str, max_sentences: int = 5) -> str:
    """Extractive summarization using TF-IDF sentence scoring."""
    sentences = re.split(r'(?<=[.!?])\s+', text.strip())
    sentences = [s.strip() for s in sentences if len(s.strip()) > 20]

    if not sentences:
        return text[:300]

    if len(sentences) <= max_sentences:
        return ' '.join(sentences)

    # Build word frequency with numpy
    all_words = re.findall(r'\b[a-zA-Z]{3,}\b', text.lower())
    word_freq = Counter(all_words)
    max_freq = max(word_freq.values()) if word_freq else 1

    # Score each sentence
    scores = []
    for sentence in sentences:
        words = re.findall(r'\b[a-zA-Z]{3,}\b', sentence.lower())
        score = np.sum([word_freq.get(w, 0) / max_freq for w in words])
        scores.append(score)

    # Pick top sentences in original order
    top_indices = np.argsort(scores)[-max_sentences:]
    top_indices = sorted(top_indices)
    summary_sentences = [sentences[i] for i in top_indices]
    return ' '.join(summary_sentences)


# ─── NAMED ENTITY RECOGNITION ─────────────────────────────────────────────────

def extract_entities(text: str) -> list:
    """Extract named entities using spaCy NER."""
    try:
        import spacy
        nlp = spacy.load('en_core_web_sm')
        doc = nlp(text[:50000])
        entities = [
            {'text': ent.text, 'label': ent.label_, 'description': spacy.explain(ent.label_) or ''}
            for ent in doc.ents
        ]
        # Deduplicate
        seen = set()
        unique = []
        for e in entities:
            key = (e['text'].lower(), e['label'])
            if key not in seen:
                seen.add(key)
                unique.append(e)
        return unique[:30]
    except Exception as e:
        logger.warning(f"NER failed: {e}")
        return []


# ─── SENTIMENT ANALYSIS ───────────────────────────────────────────────────────

def analyze_sentiment(text: str) -> dict:
    """
    Sentiment analysis using transformers or TextBlob fallback.
    Returns label and score.
    """
    try:
        from transformers import pipeline
        classifier = pipeline("sentiment-analysis", model="distilbert-base-uncased-finetuned-sst-2-english")
        chunk = text[:512]
        result = classifier(chunk)[0]
        return {'label': result['label'], 'score': round(result['score'], 4)}
    except Exception:
        pass

    try:
        from textblob import TextBlob
        blob = TextBlob(text)
        polarity = blob.sentiment.polarity
        if polarity > 0.1:
            label = 'POSITIVE'
        elif polarity < -0.1:
            label = 'NEGATIVE'
        else:
            label = 'NEUTRAL'
        return {'label': label, 'score': round(abs(polarity), 4)}
    except Exception:
        pass

    # Simple lexicon fallback
    positive_words = {'good', 'great', 'excellent', 'positive', 'wonderful', 'best', 'happy', 'love', 'amazing'}
    negative_words = {'bad', 'terrible', 'poor', 'negative', 'worst', 'hate', 'awful', 'horrible', 'sad'}
    words = set(re.findall(r'\b\w+\b', text.lower()))
    pos_count = len(words & positive_words)
    neg_count = len(words & negative_words)
    if pos_count > neg_count:
        return {'label': 'POSITIVE', 'score': 0.6}
    elif neg_count > pos_count:
        return {'label': 'NEGATIVE', 'score': 0.6}
    return {'label': 'NEUTRAL', 'score': 0.5}


# ─── DOCUMENT CLASSIFICATION ──────────────────────────────────────────────────

def classify_document(text: str) -> str:
    """
    Rule-based + ML document classification.
    Categories: Legal, Medical, Financial, Technical, Academic, News, General
    """
    text_lower = text.lower()

    rules = {
        'Legal': ['contract', 'agreement', 'plaintiff', 'defendant', 'court', 'clause', 'jurisdiction', 'liability'],
        'Medical': ['patient', 'diagnosis', 'symptoms', 'treatment', 'clinical', 'dosage', 'prescription', 'surgery'],
        'Financial': ['revenue', 'profit', 'balance sheet', 'invoice', 'tax', 'equity', 'dividend', 'fiscal'],
        'Technical': ['algorithm', 'software', 'database', 'api', 'code', 'function', 'variable', 'system'],
        'Academic': ['abstract', 'hypothesis', 'methodology', 'research', 'references', 'citation', 'literature'],
        'News': ['according to', 'reported', 'announced', 'press release', 'spokesperson', 'journalist'],
    }

    scores = {}
    for category, keywords in rules.items():
        score = sum(text_lower.count(kw) for kw in keywords)
        scores[category] = score

    best = max(scores, key=scores.get)
    return best if scores[best] > 0 else 'General'


# ─── QUESTION ANSWERING ───────────────────────────────────────────────────────

def answer_question(context: str, question: str) -> str:
    """Answer a question based on document context using transformers QA pipeline."""
    try:
        from transformers import pipeline
        qa = pipeline("question-answering", model="distilbert-base-cased-distilled-squad")
        result = qa(question=question, context=context[:3000])
        answer = result.get('answer', '')
        score = result.get('score', 0)
        if score < 0.1:
            return "I couldn't find a confident answer to that question in the document."
        return answer
    except Exception as e:
        logger.warning(f"QA failed: {e}")
        # Fallback: sentence similarity
        return _simple_qa_fallback(context, question)


def _simple_qa_fallback(context: str, question: str) -> str:
    """Find the most relevant sentence as answer."""
    question_words = set(re.findall(r'\b[a-zA-Z]{3,}\b', question.lower()))
    sentences = re.split(r'(?<=[.!?])\s+', context)
    best_sentence = ''
    best_score = 0
    for sentence in sentences:
        sent_words = set(re.findall(r'\b[a-zA-Z]{3,}\b', sentence.lower()))
        overlap = len(question_words & sent_words)
        if overlap > best_score:
            best_score = overlap
            best_sentence = sentence
    return best_sentence if best_sentence else "No relevant answer found in the document."


# ─── MAIN PROCESSOR ───────────────────────────────────────────────────────────

def process_document(document, tool: str) -> dict:
    """
    Master processing function.
    Returns a dict of results based on the tool selected.
    """
    file_path = document.file.path
    results = {}

    # Step 1: Extract text
    raw_text = extract_text_ocr(file_path)
    results['raw_text'] = raw_text

    if not raw_text or raw_text.startswith('['):
        results['error'] = 'Could not extract text from this file.'
        return results

    # Step 2: Always compute stats
    stats = compute_text_stats(raw_text)
    results.update(stats)

    # Step 3: Tool-specific processing
    if tool == 'extract_text':
        pass  # raw_text already set

    elif tool == 'summarize':
        results['summary'] = summarize_text(raw_text)

    elif tool == 'extract_keywords':
        results['keywords'] = extract_keywords(raw_text)

    elif tool == 'classify':
        results['classification'] = classify_document(raw_text)
        results['keywords'] = extract_keywords(raw_text, top_n=10)

    elif tool == 'sentiment':
        sentiment = analyze_sentiment(raw_text)
        results['sentiment'] = sentiment['label']
        results['sentiment_score'] = sentiment['score']

    elif tool == 'qa':
        results['summary'] = _extractive_summarize(raw_text, 3)

    elif tool == 'translate':
        # Placeholder: integrate Google Translate API or Helsinki-NLP models
        results['summary'] = raw_text[:500] + '...\n[Translation requires Google Translate API key]'

    # Always extract entities and keywords for rich results
    results['entities'] = extract_entities(raw_text)
    if 'keywords' not in results:
        results['keywords'] = extract_keywords(raw_text, top_n=10)
    if 'classification' not in results:
        results['classification'] = classify_document(raw_text)

    return results
