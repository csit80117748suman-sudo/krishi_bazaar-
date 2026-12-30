import os
import sys
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "krishi_bazzar.settings")
django.setup()

from rest_framework.test import APIClient
from accounts.models import User
from products.models import Product, Category
from orders.models import Order
from cart.models import CartItem

print("=" * 60)
print("RUNNING END-TO-END KRISHI BAZZAR SYSTEM TEST")
print("=" * 60)

client = APIClient()

# 1. Test Admin Login & Stats
admin_login = client.post("/api/auth/login/", {"username": "admin", "password": "admin123", "role": "admin"})
assert admin_login.status_code == 200, f"Admin login failed: {admin_login.data}"
admin_token = admin_login.data["access"]
print("[PASS] Admin Login: SUCCESS")

client.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_token}")
stats_res = client.get("/api/auth/admin/stats/")
assert stats_res.status_code == 200, f"Admin stats failed: {stats_res.data}"
print(f"[PASS] Admin Stats API: SUCCESS (Users: {stats_res.data['total_users']}, Products: {stats_res.data['total_products']}, Orders: {stats_res.data['total_orders']}, Revenue: Rs. {stats_res.data['total_revenue']})")

admin_users = client.get("/api/auth/admin/users/")
assert admin_users.status_code == 200
print(f"[PASS] Admin Users API: SUCCESS ({len(admin_users.data)} users found)")

# 2. Test Category API
cat_res = client.get("/api/categories/")
assert cat_res.status_code == 200
print(f"[PASS] Categories API: SUCCESS ({len(cat_res.data)} categories returned)")

# 3. Test Public Products API
prod_res = client.get("/api/products/")
assert prod_res.status_code == 200
prods_list = prod_res.data.get("results", prod_res.data)
assert len(prods_list) > 0
first_prod = prods_list[0]
print(f"[PASS] Public Products Listing API: SUCCESS ({len(prods_list)} products, sample: '{first_prod['product_name']}', image: '{first_prod['image']}')")

# 4. Test Seller Login & Product Management
seller_login = client.post("/api/auth/login/", {"username": "ram_farmer", "password": "seller123", "role": "seller"})
assert seller_login.status_code == 200
seller_token = seller_login.data["access"]
print("[PASS] Seller Login: SUCCESS")

client.credentials(HTTP_AUTHORIZATION=f"Bearer {seller_token}")
seller_prods = client.get("/api/products/mine/")
assert seller_prods.status_code == 200
print(f"[PASS] Seller Products API: SUCCESS ({len(seller_prods.data)} items in seller inventory)")

seller_orders = client.get("/api/orders/seller/")
assert seller_orders.status_code == 200
print(f"[PASS] Seller Orders API: SUCCESS ({len(seller_orders.data)} orders for seller)")

# 5. Test Buyer Login, Cart, & Checkout
buyer_login = client.post("/api/auth/login/", {"username": "suman", "password": "buyer123", "role": "buyer"})
assert buyer_login.status_code == 200
buyer_token = buyer_login.data["access"]
print("[PASS] Buyer Login: SUCCESS")

client.credentials(HTTP_AUTHORIZATION=f"Bearer {buyer_token}")

# Clear cart first
client.delete("/api/cart/clear/")

# Add product to cart
add_cart = client.post("/api/cart/", {"product": first_prod["id"], "quantity": 2})
assert add_cart.status_code == 201, f"Add to cart failed: {add_cart.data}"
print(f"[PASS] Cart Add Item API: SUCCESS (Added 2 units of '{first_prod['product_name']}')")

cart_res = client.get("/api/cart/")
assert cart_res.status_code == 200
assert len(cart_res.data["items"]) == 1
print(f"[PASS] Cart View API: SUCCESS (Total: Rs. {cart_res.data['total']}, Count: {cart_res.data['item_count']})")

# Update cart quantity
cart_item_id = cart_res.data["items"][0]["id"]
patch_cart = client.patch(f"/api/cart/{cart_item_id}/", {"quantity": 3})
assert patch_cart.status_code == 200
print("[PASS] Cart Quantity Update API: SUCCESS")

# Checkout order (COD)
checkout_res = client.post("/api/orders/checkout/", {
    "payment_method": "cash_on_delivery",
    "delivery_name": "Suman Shrestha",
    "delivery_phone": "9801122334",
    "delivery_city": "Kathmandu",
    "delivery_address": "New Baneshwor, Ward 10",
})
assert checkout_res.status_code == 201, f"Checkout failed: {checkout_res.data}"
created_order = checkout_res.data
order_id = created_order["id"]
print(f"[PASS] Order Placement (COD) API: SUCCESS (Created Order #{order_id}, Total: Rs. {created_order['total_amount']})")

# Verify cart is now empty
cart_after = client.get("/api/cart/")
assert len(cart_after.data["items"]) == 0
print("[PASS] Cart Auto-Empty on Checkout: SUCCESS")

# Buyer order history
my_orders = client.get("/api/orders/")
assert my_orders.status_code == 200
print(f"[PASS] Buyer Order History API: SUCCESS ({len(my_orders.data)} orders)")

# Order detail
order_detail = client.get(f"/api/orders/{order_id}/")
assert order_detail.status_code == 200
print(f"[PASS] Order Detail API: SUCCESS (Order #{order_id} status: {order_detail.data['order_status']})")

# 6. Test Seller Order Status Update
client.credentials(HTTP_AUTHORIZATION=f"Bearer {seller_token}")
status_update = client.patch(f"/api/orders/{order_id}/status/", {"order_status": "out_for_delivery"})
assert status_update.status_code == 200
print(f"[PASS] Seller Order Fulfillment Advance API: SUCCESS (New status: {status_update.data['order_status']})")

# 7. Test Admin Order Status & Payment Update
client.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_token}")
admin_status = client.patch(f"/api/orders/{order_id}/status/", {"order_status": "delivered", "payment_status": "paid"})
assert admin_status.status_code == 200
print(f"[PASS] Admin Order & Payment Status API: SUCCESS (Order #{order_id} delivered & paid)")

# 8. Test eSewa payment initiation
client.credentials(HTTP_AUTHORIZATION=f"Bearer {buyer_token}")
# Place an eSewa order
client.post("/api/cart/", {"product": first_prod["id"], "quantity": 1})
esewa_order_res = client.post("/api/orders/checkout/", {
    "payment_method": "esewa",
    "delivery_name": "Suman Shrestha",
    "delivery_phone": "9801122334",
    "delivery_city": "Kathmandu",
    "delivery_address": "New Baneshwor",
})
assert esewa_order_res.status_code == 201
esewa_order_id = esewa_order_res.data["id"]

esewa_initiate = client.post(f"/api/payments/esewa/initiate/{esewa_order_id}/")
assert esewa_initiate.status_code == 200
assert "signature" in esewa_initiate.data
assert "transaction_uuid" in esewa_initiate.data
print(f"[PASS] eSewa Payment HMAC Signing & Initiation API: SUCCESS (Form fields generated for Order #{esewa_order_id})")

print("=" * 60)
print("ALL END-TO-END TESTS PASSED WITH 100% SUCCESS!")
print("=" * 60)
