from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import User


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    confirm_password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = [
            "username", "email", "full_name", "phone", "password", "confirm_password",
            "role", "address", "shop_name", "shop_address",
        ]

    def validate(self, attrs):
        if attrs["password"] != attrs.pop("confirm_password"):
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        if attrs.get("role") not in (User.ROLE_BUYER, User.ROLE_SELLER):
            raise serializers.ValidationError({"role": "role must be 'buyer' or 'seller'."})
        if User.objects.filter(username=attrs["username"]).exists():
            raise serializers.ValidationError({"username": "Username already exists."})
        if User.objects.filter(email=attrs["email"]).exists():
            raise serializers.ValidationError({"email": "Email already exists."})
        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id", "username", "email", "full_name", "phone", "address",
            "role", "shop_name", "shop_address", "is_approved", "is_active", "profile_pic", "created_at",
            "is_staff", "is_superuser",
        ]
        read_only_fields = ["id", "username", "email", "role", "created_at"]


class AdminUserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id", "username", "email", "full_name", "phone", "address",
            "role", "shop_name", "shop_address", "is_approved", "is_active", "created_at",
            "is_staff", "is_superuser",
        ]
        read_only_fields = ["id", "username", "email", "created_at"]


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, min_length=6)
    confirm_password = serializers.CharField(required=True, min_length=6)

    def validate(self, attrs):
        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "New passwords do not match."})
        return attrs


class KrishiTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Login with username OR email + password + optional role.
    """
    username_field = "username"

    def validate(self, attrs):
        login_id = attrs.get("username", "").strip()
        password = attrs.get("password")
        requested_role = self.initial_data.get("role")

        user = User.objects.filter(username__iexact=login_id).first() or User.objects.filter(email__iexact=login_id).first()
        if not user or not user.check_password(password):
            raise serializers.ValidationError({"detail": "Invalid username/email or password."})
        if not user.is_active:
            raise serializers.ValidationError({"detail": "Account is disabled. Please contact support."})

        # If role was explicitly specified and user is not an admin, verify role
        if requested_role and user.role != "admin" and user.role != requested_role:
            raise serializers.ValidationError({
                "detail": f"This account is registered as a {user.role.title()}, not a {requested_role.title()}."
            })

        refresh = self.get_token(user)
        return {
            "refresh": str(refresh),
            "access": str(refresh.access_token),
            "user": UserSerializer(user).data,
        }

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        token["username"] = user.username
        return token
