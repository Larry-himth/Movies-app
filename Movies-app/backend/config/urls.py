"""
URL configuration for config project.
"""
from django.contrib import admin
from django.urls import include, path

from config.health import health

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/health/', health, name='health'),
    path('api/auth/', include('apps.users.urls')),
    path('api/movies/', include('apps.movies.urls')),
    path('api/reviews/', include('apps.reviews.urls')),
    path('api/downloads/', include('apps.downloads.urls')),
    path('api/admin/', include('apps.admin_api.urls')),
    path('api/notifications/', include('apps.notifications.urls')),
]
