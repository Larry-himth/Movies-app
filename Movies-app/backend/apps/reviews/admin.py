from django.contrib import admin

from .models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ["movie", "user", "stars", "is_hidden", "created_at"]
    list_filter = ["is_hidden", "stars"]
    search_fields = ["movie__title", "user__email"]
