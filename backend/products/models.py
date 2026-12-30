from django.conf import settings
from django.db import models


class Category(models.Model):
    name = models.CharField(max_length=100)
    icon = models.CharField(max_length=10, default="🌿")

    def __str__(self):
        return self.name


class Product(models.Model):
    seller = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="products",
                                limit_choices_to={"role": "seller"})
    category = models.ForeignKey(Category, on_delete=models.SET_DEFAULT, default=1, related_name="products")
    product_name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    stock_quantity = models.PositiveIntegerField(default=0)
    unit = models.CharField(max_length=30, default="kg")
    image = models.ImageField(upload_to="products/", default="products/default_product.png")
    is_available = models.BooleanField(default=True)
    total_sold = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.product_name
