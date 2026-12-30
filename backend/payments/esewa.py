"""
eSewa ePay v2 helpers (same gateway/endpoint the original PHP app posted to:
https://rc-epay.esewa.com.np/api/epay/main/v2/form).

eSewa v2 requires an HMAC-SHA256 signature over a fixed field string, and on
callback returns a base64-encoded JSON payload with its own signature to verify.
Docs: https://developer.esewa.com.np/pages/Epay#/2%20-%20Integration
"""
import base64
import hashlib
import hmac
import json
import uuid

from django.conf import settings


def build_signature(total_amount, transaction_uuid, product_code):
    message = f"total_amount={total_amount},transaction_uuid={transaction_uuid},product_code={product_code}"
    digest = hmac.new(settings.ESEWA_SECRET_KEY.encode(), message.encode(), hashlib.sha256).digest()
    return base64.b64encode(digest).decode()


def build_payment_form(order):
    """Returns the exact field set the frontend should POST to ESEWA_FORM_URL."""
    transaction_uuid = f"{order.id}-{uuid.uuid4().hex[:8]}"
    order.esewa_transaction_uuid = transaction_uuid
    order.save(update_fields=["esewa_transaction_uuid"])

    total_amount = str(order.total_amount)
    signature = build_signature(total_amount, transaction_uuid, settings.ESEWA_PRODUCT_CODE)

    return {
        "amount": total_amount,
        "tax_amount": "0",
        "total_amount": total_amount,
        "transaction_uuid": transaction_uuid,
        "product_code": settings.ESEWA_PRODUCT_CODE,
        "product_service_charge": "0",
        "product_delivery_charge": "0",
        "success_url": f"{settings.BACKEND_URL}/api/payments/esewa/success/",
        "failure_url": f"{settings.BACKEND_URL}/api/payments/esewa/failure/",
        "signed_field_names": "total_amount,transaction_uuid,product_code",
        "signature": signature,
        "form_url": settings.ESEWA_FORM_URL,
    }


def decode_callback(data_param):
    """eSewa's success redirect appends ?data=<base64 JSON>. Decode + verify it."""
    decoded = json.loads(base64.b64decode(data_param).decode())
    expected_sig = build_signature(
        decoded["total_amount"], decoded["transaction_uuid"], decoded["product_code"]
    )
    decoded["_signature_valid"] = hmac.compare_digest(expected_sig, decoded.get("signature", ""))
    return decoded
