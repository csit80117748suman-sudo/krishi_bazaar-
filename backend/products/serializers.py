from rest_framework import serializers

from .models import Category, Product


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(source="products.count", read_only=True)

    class Meta:
        model = Category
        fields = ["id", "name", "icon", "product_count"]


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    seller_name = serializers.SerializerMethodField()
    seller_id = serializers.IntegerField(source="seller.id", read_only=True)
    image = serializers.ImageField(required=False, allow_null=True)

    class Meta:
        model = Product
        fields = [
            "id", "seller_id", "seller_name", "category", "category_name",
            "product_name", "description", "price", "stock_quantity", "unit",
            "image", "is_available", "total_sold", "created_at",
        ]
        read_only_fields = ["id", "total_sold", "created_at"]

    def get_seller_name(self, obj):
        if not obj.seller:
            return "Unknown Seller"
        return obj.seller.shop_name or obj.seller.full_name or obj.seller.username

    def create(self, validated_data):
        request = self.context.get("request")
        if request and request.user.is_authenticated and "seller" not in validated_data:
            validated_data["seller"] = request.user
        return super().create(validated_data)
