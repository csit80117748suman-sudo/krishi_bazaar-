from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("username", "email", "role", "full_name", "shop_name", "is_approved")
    list_filter = ("role", "is_approved")
    fieldsets = BaseUserAdmin.fieldsets + (
        ("Krishi Bazzar profile", {
            "fields": ("role", "full_name", "phone", "address", "profile_pic",
                       "shop_name", "shop_address", "is_approved"),
        }),
    )
