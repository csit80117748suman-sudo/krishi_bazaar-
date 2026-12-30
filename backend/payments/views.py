import binascii

from django.conf import settings
from django.shortcuts import redirect
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from orders.models import Order

from .esewa import build_payment_form, decode_callback


class EsewaInitiateView(APIView):
    """
    POST /api/payments/esewa/initiate/<order_id>/
    Equivalent of checkout.php's inline <form action="...esewa.../v2/form">
    auto-submit. Returns the fields + URL; the React app renders/auto-submits
    a real <form> to eSewa (required — eSewa needs a browser POST, not fetch).
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, order_id):
        order = Order.objects.filter(id=order_id, buyer=request.user, payment_method="esewa").first()
        if not order:
            return Response({"detail": "Order not found."}, status=404)
        return Response(build_payment_form(order))


class EsewaSuccessView(APIView):
    """
    GET /api/payments/esewa/success/?data=...
    eSewa redirects the browser here. Verifies the signature (the original
    PHP `esewa_success.php` skipped this step and just trusted order_id).
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        data_param = request.query_params.get("data")
        redirect_base = settings.FRONTEND_URL
        if not data_param:
            return _redirect(f"{redirect_base}/checkout?error=esewa_failed")
        try:
            payload = decode_callback(data_param)
        except (binascii.Error, ValueError, KeyError):
            return _redirect(f"{redirect_base}/checkout?error=esewa_failed")

        order = Order.objects.filter(esewa_transaction_uuid=payload.get("transaction_uuid")).first()
        if not order:
            return _redirect(f"{redirect_base}/checkout?error=esewa_failed")

        if payload.get("_signature_valid") and payload.get("status") == "COMPLETE":
            order.payment_status = "paid"
            order.order_status = "confirmed"
            order.esewa_ref_id = payload.get("transaction_code", "")
            order.save(update_fields=["payment_status", "order_status", "esewa_ref_id"])
            return _redirect(f"{redirect_base}/order-success/{order.id}?method=esewa")

        order.payment_status = "failed"
        order.order_status = "cancelled"
        order.save(update_fields=["payment_status", "order_status"])
        return _redirect(f"{redirect_base}/checkout?error=esewa_failed")


class EsewaFailureView(APIView):
    """GET /api/payments/esewa/failure/ -> esewa_failure.php equivalent"""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        order_id = request.query_params.get("order_id") or request.query_params.get("oid")
        if order_id:
            Order.objects.filter(id=order_id).update(payment_status="failed", order_status="cancelled")
        return _redirect(f"{settings.FRONTEND_URL}/checkout?error=esewa_failed")


def _redirect(url):
    return redirect(url)
