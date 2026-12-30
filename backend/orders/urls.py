from django.urls import path

from .views import (
    AdminOrdersListView,
    MyOrdersView,
    OrderDetailView,
    OrderStatusUpdateView,
    PlaceOrderView,
    SellerOrdersView,
)

urlpatterns = [
    path("checkout/", PlaceOrderView.as_view(), name="checkout"),
    path("seller/", SellerOrdersView.as_view(), name="seller-orders"),
    path("admin/", AdminOrdersListView.as_view(), name="admin-orders"),
    path("<int:pk>/status/", OrderStatusUpdateView.as_view(), name="order-status-update"),
    path("<int:pk>/", OrderDetailView.as_view(), name="order-detail"),
    path("", MyOrdersView.as_view(), name="my-orders"),
]
