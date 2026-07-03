from rest_framework import serializers


class ReviewCreateSerializer(serializers.Serializer):
    stars = serializers.IntegerField(min_value=1, max_value=5)
    comment = serializers.CharField(max_length=4000, allow_blank=False, trim_whitespace=True)


class ReviewUpdateSerializer(serializers.Serializer):
    stars = serializers.IntegerField(min_value=1, max_value=5, required=False)
    comment = serializers.CharField(
        max_length=4000, allow_blank=False, trim_whitespace=True, required=False
    )


class ReviewOutSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    stars = serializers.IntegerField()
    comment = serializers.CharField()
    user_display_name = serializers.CharField()
    user_id = serializers.IntegerField()
    created_at = serializers.DateTimeField()
