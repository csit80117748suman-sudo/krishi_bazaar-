from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """
    Replaces the original separate `buyers` and `sellers` MySQL tables.
    `role` plays the part of "which table was this account created in".
    """
    ROLE_BUYER = "buyer"
    ROLE_SELLER = "seller"
    ROLE_ADMIN = "admin"
    ROLE_CHOICES = [
        (ROLE_BUYER, "Buyer"),
        (ROLE_SELLER, "Seller"),
        (ROLE_ADMIN, "Admin"),
    ]

    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default=ROLE_BUYER)
    full_name = models.CharField(max_length=100, blank=True)
    phone = models.CharField(max_length=15, blank=True)
    address = models.TextField(blank=True)  # buyers.address
    profile_pic = models.ImageField(upload_to="profile_pics/", null=True, blank=True)

    # seller-only fields (mirrors sellers.shop_name / shop_address / is_approved)
    shop_name = models.CharField(max_length=100, blank=True)
    shop_address = models.TextField(blank=True)
    is_approved = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if (self.is_superuser or self.is_staff) and self.role != self.ROLE_ADMIN:
            self.role = self.ROLE_ADMIN
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.username} ({self.role})"
