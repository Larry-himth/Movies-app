from django.urls import path

from .views import DownloadFileView

urlpatterns = [
    path("<int:file_id>/", DownloadFileView.as_view(), name="download-file"),
]
