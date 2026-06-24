from django.contrib import admin
from .models import Document, DocumentResult, QASession


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'tool_used', 'status', 'uploaded_at')
    list_filter = ('status', 'tool_used')
    search_fields = ('title', 'user__username')


@admin.register(DocumentResult)
class DocumentResultAdmin(admin.ModelAdmin):
    list_display = ('document', 'classification', 'sentiment', 'word_count', 'created_at')


@admin.register(QASession)
class QASessionAdmin(admin.ModelAdmin):
    list_display = ('document', 'question', 'asked_at')
