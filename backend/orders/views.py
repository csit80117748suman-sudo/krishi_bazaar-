from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.views import IsAdminRoleOrStaff

from .models import Order, OrderItem
from .serializers import OrderSerializer, OrderStatusUpdateSerializer, PlaceOrderSerializer


class PlaceOrderView(generics.CreateAPIView):
    """POST /api/orders/checkout/  -> creates the order from the cart"""
    serializer_class = PlaceOrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = serializer.save()
        return Response(OrderSerializer(order, context={"request": request}).data, status=status.HTTP_201_CREATED)


class MyOrdersView(generics.ListAPIView):
    """GET /api/orders/  -> buyer's own order history"""
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return (
            Order.objects.filter(buyer=self.request.user)
            .prefetch_related("items", "items__product", "items__seller")
            .order_by("-created_at")
        )


class OrderDetailView(generics.RetrieveAPIView):
    """GET /api/orders/<id>/  -> order detail for buyer, owning seller, or admin"""
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == "admin" or user.is_staff or user.is_superuser:
            return Order.objects.all().prefetch_related("items", "items__product", "items__seller")
        if user.role == "seller":
            return Order.objects.filter(items__seller=user).distinct().prefetch_related("items", "items__product", "items__seller")
        return Order.objects.filter(buyer=user).prefetch_related("items", "items__product", "items__seller")


class SellerOrdersView(APIView):
    """
    GET /api/orders/seller/
    Returns orders that contain at least one of this seller's products,
    trimmed to this seller's line items.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role != "seller" and request.user.role != "admin" and not request.user.is_staff:
            return Response({"detail": "Seller or admin access required."}, status=status.HTTP_403_FORBIDDEN)

        seller = request.user
        order_ids = (
            Order.objects.filter(items__seller=seller)
            .distinct()
            .order_by("-created_at")
            .values_list("id", flat=True)
        )
        orders = (
            Order.objects.filter(id__in=list(order_ids))
            .prefetch_related("items", "items__product", "items__seller")
            .order_by("-created_at")
        )
        data = []
        for order in orders:
            payload = OrderSerializer(order, context={"request": request}).data
            payload["items"] = [i for i in payload["items"] if i["seller"] == seller.id]
            data.append(payload)
        return Response(data)


class OrderStatusUpdateView(APIView):
    """
    PATCH /api/orders/<id>/status/
    Seller can update order_status for their orders.
    Admin can update order_status and payment_status.
    """
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        user = request.user
        is_admin = user.role == "admin" or user.is_staff or user.is_superuser

        if is_admin:
            order = Order.objects.filter(id=pk).first()
        elif user.role == "seller":
            order = Order.objects.filter(id=pk, items__seller=user).distinct().first()
        else:
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)

        if not order:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)

        new_order_status = request.data.get("order_status")
        new_payment_status = request.data.get("payment_status")

        valid_order_statuses = ["pending", "confirmed", "out_for_delivery", "delivered", "cancelled"]
        valid_payment_statuses = ["pending", "paid", "failed"]

        if new_order_status:
            if new_order_status not in valid_order_statuses:
                return Response({"detail": f"Invalid order_status. Must be one of: {valid_order_statuses}"}, status=400)
            order.order_status = new_order_status

        if new_payment_status and is_admin:
            if new_payment_status not in valid_payment_statuses:
                return Response({"detail": f"Invalid payment_status. Must be one of: {valid_payment_statuses}"}, status=400)
            order.payment_status = new_payment_status

        order.save()
        return Response(OrderSerializer(order, context={"request": request}).data)


class AdminOrdersListView(generics.ListAPIView):
    """GET /api/orders/admin/ -> List all orders across platform for Admin"""
    permission_classes = [IsAdminRoleOrStaff]
    serializer_class = OrderSerializer
    pagination_class = None

    def get_queryset(self):
        qs = Order.objects.all().prefetch_related("items", "items__product", "items__seller").order_by("-created_at")
        order_status = self.request.query_params.get("order_status")
        payment_status = self.request.query_params.get("payment_status")
        if order_status:
            qs = qs.filter(order_status=order_status)
        if payment_status:
            qs = qs.filter(payment_status=payment_status)
        return qs
