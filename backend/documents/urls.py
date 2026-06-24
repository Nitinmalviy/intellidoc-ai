from django.urls import path
from . import views

urlpatterns = [
    path('', views.document_list, name='document_list'),
    path('upload/<str:tool_id>/', views.upload_document, name='upload_document'),
    path('result/<int:doc_id>/', views.document_result, name='document_result'),
    path('ask/<int:doc_id>/', views.ask_question, name='ask_question'),
    path('delete/<int:doc_id>/', views.delete_document, name='delete_document'),
]
