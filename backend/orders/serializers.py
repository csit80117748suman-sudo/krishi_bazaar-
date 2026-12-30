from decimal import Decimal

from django.db import transaction
from rest_framework import serializers

from cart.models import CartItem
from products.models import Product

from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.product_name", read_only=True)
    product_unit = serializers.CharField(source="product.unit", read_only=True)
    product_image = serializers.ImageField(source="product.image", read_only=True)
    seller_name = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = [
            "id", "product", "product_name", "product_unit", "product_image",
            "seller", "seller_name", "quantity", "price",
        ]

    def get_seller_name(self, obj):
        if obj.seller:
            return obj.seller.shop_name or obj.seller.full_name or obj.seller.username
        return "Unknown Seller"


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    buyer_name = serializers.CharField(source="buyer.full_name", read_only=True)
    buyer_username = serializers.CharField(source="buyer.username", read_only=True)
    buyer_email = serializers.CharField(source="buyer.email", read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "buyer", "buyer_name", "buyer_username", "buyer_email",
            "total_amount", "payment_method", "payment_status", "order_status",
            "delivery_name", "delivery_phone", "delivery_city", "delivery_address",
            "esewa_ref_id", "created_at", "items",
        ]
        read_only_fields = [
            "id", "buyer", "total_amount", "payment_status", "order_status",
            "esewa_ref_id", "created_at", "items",
        ]


class OrderStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ["order_status", "payment_status"]


class PlaceOrderSerializer(serializers.Serializer):
    payment_method = serializers.ChoiceField(choices=["cash_on_delivery", "esewa"])
    delivery_name = serializers.CharField(max_length=100)
    delivery_phone = serializers.CharField(max_length=15)
    delivery_city = serializers.CharField(max_length=100)
    delivery_address = serializers.CharField()

    def validate(self, attrs):
        user = self.context["request"].user
        if user.role != "buyer" and user.role != "admin":
            raise serializers.ValidationError("Only buyer accounts can checkout orders.")
        return attrs

    def create(self, validated_data):
        buyer = self.context["request"].user
        cart_items = list(CartItem.objects.filter(buyer=buyer).select_related("product", "product__seller"))
        if not cart_items:
            raise serializers.ValidationError("Your cart is empty.")

        # Validate stock availability for all items first
        for ci in cart_items:
            if not ci.product.is_available:
                raise serializers.ValidationError(
                    f"'{ci.product.product_name}' is currently unavailable."
                )
            if ci.product.stock_quantity < ci.quantity:
                raise serializers.ValidationError(
                    f"Insufficient stock for '{ci.product.product_name}'. Available: {ci.product.stock_quantity} {ci.product.unit}."
                )

        total = sum(ci.product.price * ci.quantity for ci in cart_items)

        with transaction.atomic():
            order = Order.objects.create(
                buyer=buyer,
                total_amount=total,
                payment_method=validated_data["payment_method"],
                payment_status="pending",
                order_status="confirmed" if validated_data["payment_method"] == "cash_on_delivery" else "pending",
                delivery_name=validated_data["delivery_name"],
                delivery_phone=validated_data["delivery_phone"],
                delivery_city=validated_data["delivery_city"],
                delivery_address=validated_data["delivery_address"],
            )
            for ci in cart_items:
                OrderItem.objects.create(
                    order=order,
                    product=ci.product,
                    seller=ci.product.seller,
                    quantity=ci.quantity,
                    price=ci.product.price,
                )
                new_stock = max(ci.product.stock_quantity - ci.quantity, 0)
                is_available = new_stock > 0
                Product.objects.filter(pk=ci.product_id).update(
                    stock_quantity=new_stock,
                    is_available=is_available,
                    total_sold=ci.product.total_sold + ci.quantity,
                )

            CartItem.objects.filter(buyer=buyer).delete()

        return order
