from django.urls import path

from .views import EsewaFailureView, EsewaInitiateView, EsewaSuccessView

urlpatterns = [
    path("esewa/initiate/<int:order_id>/", EsewaInitiateView.as_view(), name="esewa-initiate"),
    path("esewa/success/", EsewaSuccessView.as_view(), name="esewa-success"),
    path("esewa/failure/", EsewaFailureView.as_view(), name="esewa-failure"),
]
