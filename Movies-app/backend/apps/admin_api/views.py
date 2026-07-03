from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from rest_framework import mixins, status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.movies.models import Movie
from apps.reviews.models import Review
from apps.reviews.services import all_reviews_for_moderation, set_review_hidden

from .serializers import AdminMovieSerializer, AdminReviewSerializer, AdminUserSerializer

User = get_user_model()


class AdminMovieViewSet(viewsets.ModelViewSet):
    queryset = Movie.objects.all().order_by("title")
    serializer_class = AdminMovieSerializer
    permission_classes = [IsAdminUser]

    def perform_create(self, serializer):
        serializer.save(is_admin_override=True)

    def perform_update(self, serializer):
        serializer.save(is_admin_override=True)


class AdminUserViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    queryset = User.objects.all().order_by("email")
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdminUser]

    def perform_update(self, serializer):
        target = self.get_object()
        deactivating = serializer.validated_data.get("is_active") is False
        revoking_own_staff = serializer.validated_data.get("is_staff") is False
        if target.pk == self.request.user.pk and (deactivating or revoking_own_staff):
            raise PermissionDenied("You cannot modify your own admin/active status.")
        serializer.save()

    def perform_destroy(self, instance):
        if instance.pk == self.request.user.pk:
            raise PermissionDenied("You cannot delete your own account.")
        instance.delete()


class AdminReviewListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        reviews = all_reviews_for_moderation()
        return Response(AdminReviewSerializer(reviews, many=True).data)


class AdminReviewModerateView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        review = get_object_or_404(Review, pk=pk)
        is_hidden = request.data.get("is_hidden")
        if is_hidden is None:
            return Response(
                {"detail": "is_hidden is required."}, status=status.HTTP_400_BAD_REQUEST
            )
        entry = set_review_hidden(review, bool(is_hidden))
        entry["movie_title"] = review.movie.title
        return Response(AdminReviewSerializer(entry).data)
