from django.db import models
from django.contrib.auth.models import User


class Document(models.Model):
    TOOL_CHOICES = [
        ('summarize', 'Summarize Document'),
        ('extract_text', 'Extract Text (OCR)'),
        ('extract_keywords', 'Extract Keywords'),
        ('classify', 'Classify Document'),
        ('sentiment', 'Sentiment Analysis'),
        ('qa', 'Question & Answer'),
        ('translate', 'Translate Text'),
    ]

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('done', 'Done'),
        ('failed', 'Failed'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='documents')
    title = models.CharField(max_length=255)
    file = models.FileField(upload_to='uploads/')
    file_type = models.CharField(max_length=20, blank=True)
    file_size = models.IntegerField(default=0)  # in bytes
    tool_used = models.CharField(max_length=50, choices=TOOL_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    uploaded_at = models.DateTimeField(auto_now_add=True)
    processed_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.title} ({self.tool_used})"

    def get_file_size_display(self):
        size = self.file_size
        if size < 1024:
            return f"{size} B"
        elif size < 1024 * 1024:
            return f"{size / 1024:.1f} KB"
        else:
            return f"{size / (1024 * 1024):.1f} MB"


class DocumentResult(models.Model):
    document = models.OneToOneField(Document, on_delete=models.CASCADE, related_name='result')
    raw_text = models.TextField(blank=True)        # OCR / extracted text
    summary = models.TextField(blank=True)          # NLP summary
    keywords = models.JSONField(default=list)        # keyword list
    classification = models.CharField(max_length=100, blank=True)
    sentiment = models.CharField(max_length=50, blank=True)
    sentiment_score = models.FloatField(null=True, blank=True)
    word_count = models.IntegerField(default=0)
    char_count = models.IntegerField(default=0)
    sentence_count = models.IntegerField(default=0)
    language = models.CharField(max_length=50, blank=True)
    entities = models.JSONField(default=list)        # NER results
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Result for {self.document.title}"


class QASession(models.Model):
    """Stores Q&A interactions on a document."""
    document = models.ForeignKey(Document, on_delete=models.CASCADE, related_name='qa_sessions')
    question = models.TextField()
    answer = models.TextField()
    asked_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Q: {self.question[:60]}"
