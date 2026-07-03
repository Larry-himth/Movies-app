from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

User = get_user_model()


class Command(BaseCommand):
    help = (
        "Idempotently ensures a default administrator account exists, so a "
        "fresh environment always has a known admin login. Controlled by "
        "the DEFAULT_ADMIN_EMAIL / DEFAULT_ADMIN_PASSWORD settings."
    )

    def handle(self, *args, **options):
        email = settings.DEFAULT_ADMIN_EMAIL
        password = settings.DEFAULT_ADMIN_PASSWORD

        user, created = User.objects.get_or_create(
            email=email, defaults={"is_staff": True, "is_superuser": True}
        )

        if created:
            user.set_password(password)
            user.is_staff = True
            user.is_superuser = True
            user.save()
            self.stdout.write(self.style.SUCCESS(f"Created default admin account: {email}"))
        elif not user.is_staff:
            user.is_staff = True
            user.is_superuser = True
            user.save(update_fields=["is_staff", "is_superuser"])
            self.stdout.write(self.style.SUCCESS(f"Promoted existing account to admin: {email}"))
        else:
            self.stdout.write(f"Admin account already exists: {email}")
