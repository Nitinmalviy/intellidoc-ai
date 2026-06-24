import os
import logging
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_POST

from .models import Document, DocumentResult, QASession
from .nlp_engine import process_document, answer_question

logger = logging.getLogger(__name__)

TOOLS = [
    {'id': 'summarize',        'name': 'Summarize',        'icon': '📝', 'desc': 'Get a concise summary of your document'},
    {'id': 'extract_text',     'name': 'Extract Text',     'icon': '🔍', 'desc': 'Extract all text using OCR technology'},
    {'id': 'extract_keywords', 'name': 'Keywords',         'icon': '🏷️', 'desc': 'Find the most important keywords'},
    {'id': 'classify',         'name': 'Classify',         'icon': '📂', 'desc': 'Automatically classify document type'},
    {'id': 'sentiment',        'name': 'Sentiment',        'icon': '💡', 'desc': 'Analyze the tone and sentiment'},
    {'id': 'qa',               'name': 'Q&A',              'icon': '❓', 'desc': 'Ask questions about your document'},
]


@login_required
def dashboard(request):
    docs = Document.objects.filter(user=request.user).order_by('-uploaded_at')
    stats = {
        'total': docs.count(),
        'done': docs.filter(status='done').count(),
        'processing': docs.filter(status='processing').count(),
        'failed': docs.filter(status='failed').count(),
    }
    return render(request, 'documents/dashboard.html', {
        'tools': TOOLS,
        'recent_docs': docs[:10],
        'stats': stats,
    })


@login_required
def upload_document(request, tool_id):
    tool = next((t for t in TOOLS if t['id'] == tool_id), None)
    if not tool:
        messages.error(request, 'Invalid tool selected.')
        return redirect('dashboard')

    if request.method == 'POST':
        uploaded_file = request.FILES.get('document')
        if not uploaded_file:
            messages.error(request, 'Please select a file to upload.')
            return redirect('upload_document', tool_id=tool_id)

        allowed_types = ['.pdf', '.png', '.jpg', '.jpeg', '.txt', '.docx']
        file_ext = os.path.splitext(uploaded_file.name)[1].lower()
        if file_ext not in allowed_types:
            messages.error(request, f'File type {file_ext} not supported.')
            return redirect('upload_document', tool_id=tool_id)

        if uploaded_file.size > 10 * 1024 * 1024:
            messages.error(request, 'File size must be under 10MB.')
            return redirect('upload_document', tool_id=tool_id)

        doc = Document.objects.create(
            user=request.user,
            title=uploaded_file.name,
            file=uploaded_file,
            file_type=file_ext.strip('.'),
            file_size=uploaded_file.size,
            tool_used=tool_id,
            status='processing',
        )

        # Process document
        try:
            results = process_document(doc, tool_id)
            doc_result = DocumentResult.objects.create(
                document=doc,
                raw_text=results.get('raw_text', ''),
                summary=results.get('summary', ''),
                keywords=results.get('keywords', []),
                classification=results.get('classification', ''),
                sentiment=results.get('sentiment', ''),
                sentiment_score=results.get('sentiment_score'),
                word_count=results.get('word_count', 0),
                char_count=results.get('char_count', 0),
                sentence_count=results.get('sentence_count', 0),
                entities=results.get('entities', []),
            )
            doc.status = 'done'
            doc.processed_at = timezone.now()
            doc.save()

            # Update user stats
            profile = request.user.profile
            profile.documents_processed += 1
            profile.save()

            messages.success(request, f'✅ Document processed successfully!')
            return redirect('document_result', doc_id=doc.id)

        except Exception as e:
            logger.error(f"Processing failed for doc {doc.id}: {e}")
            doc.status = 'failed'
            doc.save()
            messages.error(request, f'Processing failed: {str(e)}')
            return redirect('upload_document', tool_id=tool_id)

    return render(request, 'documents/upload.html', {'tool': tool})


@login_required
def document_result(request, doc_id):
    doc = get_object_or_404(Document, id=doc_id, user=request.user)
    result = getattr(doc, 'result', None)
    qa_sessions = QASession.objects.filter(document=doc).order_by('-asked_at')[:10]

    return render(request, 'documents/result.html', {
        'doc': doc,
        'result': result,
        'qa_sessions': qa_sessions,
        'tool': next((t for t in TOOLS if t['id'] == doc.tool_used), {}),
    })


@login_required
@require_POST
def ask_question(request, doc_id):
    doc = get_object_or_404(Document, id=doc_id, user=request.user)
    question = request.POST.get('question', '').strip()

    if not question:
        return JsonResponse({'error': 'Please enter a question.'}, status=400)

    result = getattr(doc, 'result', None)
    if not result or not result.raw_text:
        return JsonResponse({'error': 'No text available for this document.'}, status=400)

    try:
        answer = answer_question(result.raw_text, question)
        QASession.objects.create(document=doc, question=question, answer=answer)
        return JsonResponse({'answer': answer, 'question': question})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@login_required
def document_list(request):
    docs = Document.objects.filter(user=request.user).order_by('-uploaded_at')
    return render(request, 'documents/list.html', {'docs': docs, 'tools': TOOLS})


@login_required
def delete_document(request, doc_id):
    doc = get_object_or_404(Document, id=doc_id, user=request.user)
    if request.method == 'POST':
        # Delete file from disk
        if doc.file and os.path.exists(doc.file.path):
            os.remove(doc.file.path)
        doc.delete()
        messages.success(request, 'Document deleted.')
    return redirect('document_list')
