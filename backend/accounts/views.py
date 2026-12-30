from django.db.models import Count, Sum
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from orders.models import Order
from products.models import Product

from .models import User
from .serializers import (
    AdminUserUpdateSerializer,
    ChangePasswordSerializer,
    KrishiTokenObtainPairSerializer,
    RegisterSerializer,
    UserSerializer,
)


class IsAdminRoleOrStaff(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.role == "admin" or request.user.is_staff or request.user.is_superuser)
        )


class RegisterView(generics.CreateAPIView):
    """POST /api/auth/register/  (role='buyer'|'seller')"""
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {"message": "Account created successfully! You can now log in.", "user": UserSerializer(user).data},
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    """POST /api/auth/login/  -> {access, refresh, user}"""
    serializer_class = KrishiTokenObtainPairSerializer
    permission_classes = [permissions.AllowAny]


class RefreshView(TokenRefreshView):
    permission_classes = [permissions.AllowAny]


class MeView(APIView):
    """GET/PATCH /api/auth/me/  -> current user's profile (buyer, seller, or admin)"""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class ChangePasswordView(APIView):
    """POST /api/auth/change-password/"""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user
        if not user.check_password(serializer.validated_data["old_password"]):
            return Response({"old_password": ["Incorrect current password."]}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(serializer.validated_data["new_password"])
        user.save()
        return Response({"message": "Password changed successfully."})


class LogoutView(APIView):
    """
    POST /api/auth/logout/  {refresh: "..."}
    Blacklists the refresh token (client also discards the access token).
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            from rest_framework_simplejwt.tokens import RefreshToken
            RefreshToken(request.data.get("refresh")).blacklist()
        except Exception:
            pass
        return Response({"message": "Logged out."})


class AdminStatsView(APIView):
    """GET /api/auth/admin/stats/ -> System statistics for Admin Dashboard"""
    permission_classes = [IsAdminRoleOrStaff]

    def get(self, request):
        total_users = User.objects.count()
        total_buyers = User.objects.filter(role="buyer").count()
        total_sellers = User.objects.filter(role="seller").count()
        total_products = Product.objects.count()
        active_products = Product.objects.filter(is_available=True).count()
        total_orders = Order.objects.count()
        total_revenue = Order.objects.filter(payment_status="paid").aggregate(total=Sum("total_amount"))["total"] or 0
        total_sales_value = Order.objects.exclude(order_status="cancelled").aggregate(total=Sum("total_amount"))["total"] or 0

        status_counts = dict(
            Order.objects.values_list("order_status").annotate(count=Count("id"))
        )
        payment_counts = dict(
            Order.objects.values_list("payment_status").annotate(count=Count("id"))
        )

        return Response({
            "total_users": total_users,
            "total_buyers": total_buyers,
            "total_sellers": total_sellers,
            "total_products": total_products,
            "active_products": active_products,
            "total_orders": total_orders,
            "total_revenue": float(total_revenue),
            "total_sales_value": float(total_sales_value),
            "order_status_breakdown": status_counts,
            "payment_status_breakdown": payment_counts,
        })


class AdminUserListView(generics.ListAPIView):
    """GET /api/auth/admin/users/ -> Admin user management"""
    permission_classes = [IsAdminRoleOrStaff]
    serializer_class = AdminUserUpdateSerializer

    def get_queryset(self):
        qs = User.objects.all().order_by("-created_at")
        role = self.request.query_params.get("role")
        search = self.request.query_params.get("search")
        if role:
            qs = qs.filter(role=role)
        if search:
            qs = qs.filter(
                models_Q(username__icontains=search)
                | models_Q(email__icontains=search)
                | models_Q(full_name__icontains=search)
                | models_Q(shop_name__icontains=search)
            )
        return qs


def models_Q(*args, **kwargs):
    from django.db.models import Q
    return Q(*args, **kwargs)


class AdminUserDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/auth/admin/users/<id>/"""
    permission_classes = [IsAdminRoleOrStaff]
    serializer_class = AdminUserUpdateSerializer
    queryset = User.objects.all()
