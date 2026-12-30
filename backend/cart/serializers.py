from rest_framework import serializers

from products.serializers import ProductSerializer

from .models import CartItem


class CartItemSerializer(serializers.ModelSerializer):
    product_detail = ProductSerializer(source="product", read_only=True)
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = ["id", "product", "product_detail", "quantity", "subtotal", "added_at"]
        read_only_fields = ["id", "added_at"]

    def get_subtotal(self, obj):
        if not obj.product:
            return 0
        return obj.product.price * obj.quantity

    def validate(self, attrs):
        user = self.context["request"].user
        if user.role != "buyer" and user.role != "admin":
            raise serializers.ValidationError("Only buyer accounts can add products to cart.")

        product = attrs.get("product") or (self.instance.product if self.instance else None)
        quantity = attrs.get("quantity", self.instance.quantity if self.instance else 1)

        if product:
            if not product.is_available:
                raise serializers.ValidationError({"product": "This product is currently unavailable."})

            if product.stock_quantity < quantity:
                raise serializers.ValidationError({
                    "quantity": f"Only {product.stock_quantity} {product.unit} available in stock."
                })

        return attrs

    def create(self, validated_data):
        buyer = self.context["request"].user
        product = validated_data["product"]
        qty = validated_data.get("quantity", 1)

        item, created = CartItem.objects.get_or_create(
            buyer=buyer, product=product, defaults={"quantity": qty}
        )
        if not created:
            new_qty = item.quantity + qty
            if new_qty > product.stock_quantity:
                new_qty = product.stock_quantity
            item.quantity = new_qty
            item.save()
        return item
