from django.conf import settings
from django.db import models

from products.models import Product


class CartItem(models.Model):
    buyer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="cart_items",
                               limit_choices_to={"role": "buyer"})
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="+")
    quantity = models.PositiveIntegerField(default=1)
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("buyer", "product")  # re-adding = quantity bump, like the PHP cart logic
