# Krishi Bazzar — Django REST Framework + React

Krishi Bazzar is a full-stack agricultural marketplace application developed using **Django REST Framework** for the backend and **React** for the frontend. The system provides user authentication, product management, shopping cart functionality, order management, and eSewa payment integration.

## Technology Stack

| Component       | Technology                                                        |
| --------------- | ----------------------------------------------------------------- |
| Backend         | Python — **Django REST Framework**                                |
| Database        | **SQLite** (default) or **PostgreSQL** (environment configurable) |
| Frontend        | **React** with React Router and Axios                             |
| Authentication  | **JWT** using `djangorestframework-simplejwt`                     |
| Payment Gateway | **eSewa v2** with HMAC-SHA256 signing and callback verification   |
| Product Images  | Stored in `/media/products/*.jpg`                                 |

## Project Layout

```text
backend/
    Django project
    ├── accounts
    ├── products
    ├── cart
    ├── orders
    └── payments

frontend/
    React application
```

## 1. Backend Setup

```bash
cd backend

python -m venv venv

# Linux/macOS
source venv/bin/activate

# Windows
venv\Scripts\activate

pip install -r requirements.txt

cp .env.example .env

python manage.py makemigrations
python manage.py migrate

python manage.py seed_data

python manage.py runserver
```

The backend runs at:

```text
http://localhost:8000
```

### PostgreSQL Configuration

SQLite is used as the default database. PostgreSQL can be enabled through the `.env` file:

```text
DB_ENGINE=postgres
PG_NAME=
PG_USER=
PG_PASSWORD=
PG_HOST=
PG_PORT=
```

After configuring PostgreSQL, run:

```bash
python manage.py migrate
```

The project contains **23 product images** in:

```text
backend/media/products/
```

New product images uploaded through the API are also stored in this directory.

## 2. Frontend Setup

```bash
cd frontend

npm install

cp .env.example .env
```

Configure the API URL in `.env`:

```text
REACT_APP_API_URL=http://localhost:8000/api
```

Start the React application:

```bash
npm start
```

The frontend runs at:

```text
http://localhost:3000
```

# API Reference

All API endpoints are available under:

```text
/api/
```

## Authentication

### Register

```text
POST /auth/register/
```

Request:

```json
{
  "role": "buyer",
  "full_name": "User Name",
  "username": "username",
  "email": "user@example.com",
  "phone": "9800000000",
  "password": "password",
  "confirm_password": "password",
  "shop_name": ""
}
```

Available roles:

```text
buyer
seller
```

### Login

```text
POST /auth/login/
```

Request:

```json
{
  "username": "username",
  "password": "password",
  "role": "buyer"
}
```

Response:

```json
{
  "access": "...",
  "refresh": "...",
  "user": {}
}
```

### Refresh Access Token

```text
POST /auth/refresh/
```

Request:

```json
{
  "refresh": "..."
}
```

### Current User

```text
GET /auth/me/
PATCH /auth/me/
```

JWT authentication is required.

### Logout

```text
POST /auth/logout/
```

Request:

```json
{
  "refresh": "..."
}
```

# Catalog

### Categories

```text
GET /categories/
```

### Product Listing

```text
GET /products/
```

Supported query parameters:

```text
?category=
?search=
?ordering=
```

### Product Details

```text
GET /products/<id>/
```

### Add Product

```text
POST /products/
```

Seller authentication is required.

Products can be created using multipart form data with an `image` field.

### Update or Delete Product

```text
PATCH /products/<id>/
DELETE /products/<id>/
```

Only the seller who owns the product can update or delete it.

### Seller Products

```text
GET /products/mine/
```

Returns products belonging to the authenticated seller.

# Shopping Cart

Cart operations require buyer authentication.

### View Cart

```text
GET /cart/
```

Response:

```json
{
  "items": [],
  "total": 0
}
```

### Add Product to Cart

```text
POST /cart/
```

Request:

```json
{
  "product": 1,
  "quantity": 2
}
```

Adding an existing product again increases its quantity.

### Update Cart Item

```text
PATCH /cart/<id>/
```

Request:

```json
{
  "quantity": 3
}
```

### Remove Cart Item

```text
DELETE /cart/<id>/
```

# Orders

## Checkout

```text
POST /orders/checkout/
```

Request:

```json
{
  "payment_method": "esewa",
  "delivery_name": "User Name",
  "delivery_phone": "9800000000",
  "delivery_city": "Kathmandu",
  "delivery_address": "Kathmandu"
}
```

The checkout process:

1. Creates an order.
2. Creates order items from the cart.
3. Clears the cart.
4. Decreases available product stock.
5. Updates the product's `total_sold` value.

## Buyer Order History

```text
GET /orders/
```

Returns orders belonging to the authenticated buyer.

## Order Details

```text
GET /orders/<id>/
```

## Seller Orders

```text
GET /orders/seller/
```

Returns orders containing products belonging to the authenticated seller.

# eSewa Payment Integration

Krishi Bazzar integrates the **eSewa v2 payment gateway** for online payments.

## Initiate Payment

```text
POST /payments/esewa/initiate/<order_id>/
```

This endpoint returns the required signed payment fields.

The React frontend creates and automatically submits an HTML `<form>` to eSewa because the eSewa payment flow requires a browser form submission rather than an XHR request.

## Successful Payment

```text
GET /payments/esewa/success/
```

The callback process:

1. Receives the payment response from eSewa.
2. Verifies the HMAC-SHA256 signature.
3. Validates the payment information.
4. Marks the order as paid.
5. Redirects the user to the React application.

## Failed Payment

```text
GET /payments/esewa/failure/
```

The order is marked as failed and the user is redirected back to the checkout page.

# User Roles

## Buyer

Buyers can:

* Register and log in.
* Browse products.
* Search and filter products.
* Add products to the cart.
* Update and remove cart items.
* Place orders.
* Make payments through eSewa.
* View order history.
* View order details.
* Update their profile.

## Seller

Sellers can:

* Register and log in.
* Create products.
* Upload product images.
* Update their own products.
* Delete their own products.
* View their products.
* View orders containing their products.

Role-based access is handled through Django REST Framework permissions.

# Admin Panel

The application uses Django's built-in administration panel for managing:

* Users
* Categories
* Products
* Orders

The seeded administrator account is:

```text
Username: admin
Password: admin123
```

The administrator password should be changed before deploying the application to a production environment.

# Security Features

The application includes:

* JWT-based authentication.
* Access and refresh tokens.
* Role-based permissions.
* Django ORM for database operations.
* HMAC-SHA256 payment verification.
* Seller ownership validation.
* Buyer-only cart and checkout access.
* Environment-based configuration for sensitive settings.
* Secure payment callback verification.

# Product Images

Product images are stored in:

```text
backend/media/products/
```

The project includes **23 product photos**. Newly uploaded product images are automatically stored in the same directory.

# Main Features

* Buyer and seller registration
* JWT authentication
* Role-based authorization
* Product management
* Product categories
* Product search and filtering
* Product image upload
* Shopping cart
* Order management
* Stock management
* Sales tracking
* eSewa online payment
* Payment callback verification
* Django admin panel
* SQLite/PostgreSQL support
* React single-page application
* RESTful API architecture
