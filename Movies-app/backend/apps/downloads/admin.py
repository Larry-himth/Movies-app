from django.contrib import admin

from .models import MovieDownload


@admin.register(MovieDownload)
class MovieDownloadAdmin(admin.ModelAdmin):
    list_display = ["label", "movie", "uploaded_by", "file_size_bytes", "created_at"]
    search_fields = ["label", "movie__title"]
    readonly_fields = ["file_size_bytes", "uploaded_by", "created_at"]

    def save_model(self, request, obj, form, change):
        if not change:
            obj.uploaded_by = request.user
        super().save_model(request, obj, form, change)
