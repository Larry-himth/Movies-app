from django.contrib import admin

from apps.downloads.models import MovieDownload

from .models import Movie


class MovieDownloadInline(admin.TabularInline):
    model = MovieDownload
    extra = 0
    readonly_fields = ["file_size_bytes", "uploaded_by", "created_at"]


@admin.register(Movie)
class MovieAdmin(admin.ModelAdmin):
    list_display = ["title", "release_year", "average_rating", "rating_count", "tmdb_id"]
    search_fields = ["title"]
    list_filter = ["release_year", "is_admin_override"]
    inlines = [MovieDownloadInline]

    def save_model(self, request, obj, form, change):
        if change:
            obj.is_admin_override = True
        super().save_model(request, obj, form, change)

    def save_formset(self, request, form, formset, change):
        instances = formset.save(commit=False)
        for obj in instances:
            if isinstance(obj, MovieDownload) and not obj.pk:
                obj.uploaded_by = request.user
            obj.save()
        formset.save_m2m()
