from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import CartItem
from .serializers import CartItemSerializer


class CartViewSet(viewsets.ModelViewSet):
    """
    GET    /api/cart/          -> buyer's cart
    POST   /api/cart/          -> add to cart {product, quantity}
    PATCH  /api/cart/<id>/     -> change quantity
    DELETE /api/cart/<id>/     -> remove item
    DELETE /api/cart/clear/    -> empty entire cart
    """
    serializer_class = CartItemSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return CartItem.objects.filter(buyer=self.request.user).select_related("product", "product__seller")

    def list(self, request, *args, **kwargs):
        qs = self.get_queryset()
        data = self.get_serializer(qs, many=True).data
        total = sum(item["subtotal"] for item in data)
        item_count = sum(item["quantity"] for item in data)
        return Response({"items": data, "total": float(total), "item_count": item_count})

    @action(detail=False, methods=["delete", "post"])
    def clear(self, request):
        """Empty the user's cart."""
        self.get_queryset().delete()
        return Response({"message": "Cart cleared.", "items": [], "total": 0, "item_count": 0})
