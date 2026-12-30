from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Category, Product
from .permissions import IsAdminOrReadOnly, IsSellerOwnerOrReadOnly
from .serializers import CategorySerializer, ProductSerializer


class CategoryViewSet(viewsets.ModelViewSet):
    """
    GET    /api/categories/          -> List all categories (public)
    POST   /api/categories/          -> Create category (admin only)
    PATCH  /api/categories/<id>/     -> Update category (admin only)
    DELETE /api/categories/<id>/     -> Delete category (admin only)
    """
    queryset = Category.objects.all().order_by("id")
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None  # Categories are always returned as a list


class ProductViewSet(viewsets.ModelViewSet):
    """
    GET          /api/products/              -> storefront listing
    GET          /api/products/<id>/         -> product detail
    POST         /api/products/              -> seller or admin adds a product
    PATCH/DELETE /api/products/<id>/         -> seller or admin edits/removes product
    GET          /api/products/mine/         -> seller's own product list
    GET          /api/products/admin_all/    -> admin product management list
    """
    serializer_class = ProductSerializer
    permission_classes = [IsSellerOwnerOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["category", "seller", "is_available"]
    search_fields = ["product_name", "description", "seller__shop_name", "seller__full_name"]
    ordering_fields = ["price", "created_at", "total_sold", "product_name", "stock_quantity"]
    ordering = ["-created_at"]

    def get_queryset(self):
        qs = Product.objects.select_related("category", "seller").all()
        # Non-detail storefront listings should only show available products
        # unless requested by the seller (mine) or admin
        if self.action in ("list",):
            user = self.request.user
            is_admin = user.is_authenticated and (user.role == "admin" or user.is_staff or user.is_superuser)
            if self.request.query_params.get("all") == "1" and is_admin:
                return qs
            if self.request.query_params.get("mine") != "1":
                qs = qs.filter(is_available=True)
        return qs

    @action(detail=False, methods=["get"], permission_classes=[permissions.IsAuthenticated])
    def mine(self, request):
        """Seller dashboard's product list."""
        qs = Product.objects.filter(seller=request.user).select_related("category", "seller").order_by("-created_at")
        return Response(ProductSerializer(qs, many=True, context={"request": request}).data)

    @action(detail=False, methods=["get"], permission_classes=[permissions.IsAuthenticated])
    def admin_all(self, request):
        """Admin dashboard's complete product list."""
        if request.user.role != "admin" and not request.user.is_staff and not request.user.is_superuser:
            return Response({"detail": "Admin access required."}, status=status.HTTP_403_FORBIDDEN)
        qs = Product.objects.select_related("category", "seller").all().order_by("-created_at")
        return Response(ProductSerializer(qs, many=True, context={"request": request}).data)
