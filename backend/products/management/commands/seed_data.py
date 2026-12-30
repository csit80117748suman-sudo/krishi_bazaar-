import os
import shutil
from pathlib import Path
from django.core.management.base import BaseCommand
from accounts.models import User
from products.models import Category, Product
from orders.models import Order, OrderItem

CATEGORIES = [
    ("Vegetables", "🥦"),
    ("Fruits", "🍎"),
    ("Herbs & Spices", "🌿"),
    ("Grains & Pulses", "🌾"),
    ("Dairy & Eggs", "🥚"),
    ("Organic", "🌱"),
]

PRODUCTS_DATA = [
    {
        "name": "Fresh Organic Tomatoes",
        "category": "Vegetables",
        "seller": "ram_farmer",
        "price": 85.00,
        "stock": 150,
        "unit": "kg",
        "image": "products/fresh_tomatoes.jpg",
        "desc": "Freshly harvested ripe red tomatoes grown organically without chemical pesticides in Kavre farm.",
        "sold": 45,
    },
    {
        "name": "Green Bell Peppers (Capsicum)",
        "category": "Vegetables",
        "seller": "ram_farmer",
        "price": 120.00,
        "stock": 80,
        "unit": "kg",
        "image": "products/green_capsicum.jpg",
        "desc": "Crispy, fresh green capsicums packed with vitamins. Perfect for salads and curries.",
        "sold": 22,
    },
    {
        "name": "Local Cauliflower (Gobi)",
        "category": "Vegetables",
        "seller": "ram_farmer",
        "price": 70.00,
        "stock": 120,
        "unit": "kg",
        "image": "products/cauliflower.jpg",
        "desc": "Crisp local farm cauliflower with tightly packed white florets.",
        "sold": 38,
    },
    {
        "name": "Red Cabbage",
        "category": "Vegetables",
        "seller": "sita_agro",
        "price": 95.00,
        "stock": 60,
        "unit": "kg",
        "image": "products/red_cabbage.jpg",
        "desc": "Nutrient-rich red cabbage, vibrant color and crunchy texture.",
        "sold": 15,
    },
    {
        "name": "Organic Red Apples (Mustang)",
        "category": "Fruits",
        "seller": "sita_agro",
        "price": 280.00,
        "stock": 90,
        "unit": "kg",
        "image": "products/red_apples.jpg",
        "desc": "Juicy and sweet organic apples sourced straight from the orchards of Mustang.",
        "sold": 54,
    },
    {
        "name": "Fresh Sweet Bananas",
        "category": "Fruits",
        "seller": "sita_agro",
        "price": 130.00,
        "stock": 110,
        "unit": "dozen",
        "image": "products/sweet_bananas.jpg",
        "desc": "Naturally ripened sweet bananas from Chitwan, full of potassium and energy.",
        "sold": 60,
    },
    {
        "name": "Organic Green Broccoli",
        "category": "Organic",
        "seller": "ram_farmer",
        "price": 140.00,
        "stock": 45,
        "unit": "kg",
        "image": "products/green_broccoli.jpg",
        "desc": "High-fiber organic broccoli grown in mountain terrace farms.",
        "sold": 19,
    },
    {
        "name": "Crisp Farm Carrots",
        "category": "Vegetables",
        "seller": "ram_farmer",
        "price": 65.00,
        "stock": 200,
        "unit": "kg",
        "image": "products/farm_carrots.jpg",
        "desc": "Crunchy, sweet farm carrots rich in beta carotene.",
        "sold": 80,
    },
    {
        "name": "Fresh Spinach (Palungo)",
        "category": "Organic",
        "seller": "ram_farmer",
        "price": 50.00,
        "stock": 75,
        "unit": "bunch",
        "image": "products/fresh_spinach.jpg",
        "desc": "Iron-rich tender green spinach leaves plucked daily at dawn.",
        "sold": 40,
    },
    {
        "name": "Organic Ginger (Aduwa)",
        "category": "Herbs & Spices",
        "seller": "sita_agro",
        "price": 180.00,
        "stock": 50,
        "unit": "kg",
        "image": "products/organic_ginger.jpg",
        "desc": "Strong aroma and intense flavor raw mountain ginger.",
        "sold": 30,
    },
    {
        "name": "Garlic (Lasun)",
        "category": "Herbs & Spices",
        "seller": "sita_agro",
        "price": 260.00,
        "stock": 40,
        "unit": "kg",
        "image": "products/fresh_garlic.jpg",
        "desc": "Aromatic local dry garlic cloves with potent medicinal properties.",
        "sold": 25,
    },
    {
        "name": "Fresh Mountain Turmeric (Besar)",
        "category": "Herbs & Spices",
        "seller": "sita_agro",
        "price": 220.00,
        "stock": 65,
        "unit": "kg",
        "image": "products/raw_turmeric.jpg",
        "desc": "High-curcumin organic fresh raw turmeric roots.",
        "sold": 18,
    },
    {
        "name": "Pure Cow Milk (Fresh Daily)",
        "category": "Dairy & Eggs",
        "seller": "hari_dairy",
        "price": 90.00,
        "stock": 100,
        "unit": "liter",
        "image": "products/pure_cow_milk.jpg",
        "desc": "Unprocessed 100% pure cow milk directly from grass-fed cows.",
        "sold": 120,
    },
    {
        "name": "Free-Range Farm Eggs",
        "category": "Dairy & Eggs",
        "seller": "hari_dairy",
        "price": 450.00,
        "stock": 80,
        "unit": "crate (30 pcs)",
        "image": "products/farm_eggs.jpg",
        "desc": "Fresh brown eggs from organically raised free-range local hens.",
        "sold": 70,
    },
    {
        "name": "Artisanal Cow Ghee (Danfe Ghee)",
        "category": "Dairy & Eggs",
        "seller": "hari_dairy",
        "price": 1200.00,
        "stock": 35,
        "unit": "kg",
        "image": "products/artisanal_ghee.jpg",
        "desc": "Traditional Bilona method cultured cow milk ghee with rich golden aroma.",
        "sold": 33,
    },
    {
        "name": "Organic Basmati Rice (Jumla Marsi)",
        "category": "Grains & Pulses",
        "seller": "ram_farmer",
        "price": 320.00,
        "stock": 150,
        "unit": "kg",
        "image": "products/marsi_rice.jpg",
        "desc": "Renowned highland Marsi red rice grown in the cold waters of Jumla.",
        "sold": 45,
    },
    {
        "name": "Black Lentils (Kalo Daal / Maas)",
        "category": "Grains & Pulses",
        "seller": "ram_farmer",
        "price": 190.00,
        "stock": 90,
        "unit": "kg",
        "image": "products/black_lentils.jpg",
        "desc": "Protein-rich mountain black lentils for making delicious traditional Nepali dal.",
        "sold": 28,
    },
    {
        "name": "Organic Yellow Lentils (Rahar Daal)",
        "category": "Grains & Pulses",
        "seller": "ram_farmer",
        "price": 210.00,
        "stock": 100,
        "unit": "kg",
        "image": "products/yellow_lentils.jpg",
        "desc": "Unpolished clean organic pigeon pea yellow lentils.",
        "sold": 35,
    },
    {
        "name": "Fresh Sweet Oranges (Suntala)",
        "category": "Fruits",
        "seller": "sita_agro",
        "price": 160.00,
        "stock": 85,
        "unit": "kg",
        "image": "products/fresh_oranges.jpg",
        "desc": "Sweet and tangy juicy oranges from Syangja orchards.",
        "sold": 50,
    },
    {
        "name": "Organic Pomegranate (Anaar)",
        "category": "Fruits",
        "seller": "sita_agro",
        "price": 350.00,
        "stock": 40,
        "unit": "kg",
        "image": "products/pomegranate.jpg",
        "desc": "Deep ruby red juicy arils packed with powerful antioxidants.",
        "sold": 16,
    },
    {
        "name": "Fresh Green Chili (Khursani)",
        "category": "Herbs & Spices",
        "seller": "ram_farmer",
        "price": 90.00,
        "stock": 70,
        "unit": "kg",
        "image": "products/green_chili.jpg",
        "desc": "Fiery and aromatic spicy green chilies.",
        "sold": 42,
    },
    {
        "name": "Fresh Mountain Honey",
        "category": "Organic",
        "seller": "hari_dairy",
        "price": 950.00,
        "stock": 50,
        "unit": "kg",
        "image": "products/mountain_honey.jpg",
        "desc": "100% raw wild mountain bee honey collected sustainably.",
        "sold": 29,
    },
    {
        "name": "Fresh Green Peas (Kerau)",
        "category": "Vegetables",
        "seller": "ram_farmer",
        "price": 110.00,
        "stock": 95,
        "unit": "kg",
        "image": "products/green_peas.jpg",
        "desc": "Sweet and tender green peas in pod, fresh from morning harvest.",
        "sold": 64,
    },
]


class Command(BaseCommand):
    help = "Seed categories, users (admin, sellers, buyers), products, and demo orders"

    def handle(self, *args, **kwargs):
        # 1. Categories
        cat_map = {}
        for name, icon in CATEGORIES:
            cat, _ = Category.objects.get_or_create(name=name, defaults={"icon": icon})
            cat_map[name] = cat
        self.stdout.write(self.style.SUCCESS(f"Categories verified ({len(cat_map)} categories)."))

        # 2. Admin User
        admin_user, created = User.objects.get_or_create(
            username="admin",
            defaults={
                "email": "admin@krishibazzar.local",
                "role": User.ROLE_ADMIN,
                "full_name": "Krishi Bazzar Admin",
                "is_staff": True,
                "is_superuser": True,
            },
        )
        if created:
            admin_user.set_password("admin123")
            admin_user.save()
            self.stdout.write(self.style.SUCCESS("Created Admin: admin / admin123"))
        else:
            admin_user.is_staff = True
            admin_user.is_superuser = True
            admin_user.role = User.ROLE_ADMIN
            admin_user.save()

        # 3. Seller Users
        sellers_data = [
            ("ram_farmer", "ram@krishibazzar.local", "Ram Bahadur Thapa", "Ram's Organic Farm", "Kavrepalanchok, Nepal", "9841234567"),
            ("sita_agro", "sita@krishibazzar.local", "Sita Sharma", "Sita Agro Fresh", "Bharatpur, Chitwan, Nepal", "9851098765"),
            ("hari_dairy", "hari@krishibazzar.local", "Hari Prasad Gurung", "Hari Fresh Dairy & Poultry", "Pokhara, Kaski, Nepal", "9812345678"),
        ]
        seller_map = {}
        for username, email, full_name, shop_name, shop_address, phone in sellers_data:
            s_user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "email": email,
                    "role": User.ROLE_SELLER,
                    "full_name": full_name,
                    "shop_name": shop_name,
                    "shop_address": shop_address,
                    "phone": phone,
                    "is_approved": True,
                },
            )
            if created:
                s_user.set_password("seller123")
                s_user.save()
                self.stdout.write(self.style.SUCCESS(f"Created Seller: {username} / seller123 ({shop_name})"))
            seller_map[username] = s_user

        # 4. Buyer Users
        buyers_data = [
            ("suman", "suman@krishibazzar.local", "Suman Shrestha", "Baneshwor, Kathmandu, Nepal", "9801122334"),
            ("anita", "anita@krishibazzar.local", "Anita Rai", "Patan, Lalitpur, Nepal", "9861234567"),
        ]
        buyer_map = {}
        for username, email, full_name, address, phone in buyers_data:
            b_user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "email": email,
                    "role": User.ROLE_BUYER,
                    "full_name": full_name,
                    "address": address,
                    "phone": phone,
                },
            )
            if created:
                b_user.set_password("buyer123")
                b_user.save()
                self.stdout.write(self.style.SUCCESS(f"Created Buyer: {username} / buyer123"))
            else:
                # Ensure password is buyer123 for convenience
                b_user.set_password("buyer123")
                b_user.save()
            buyer_map[username] = b_user

        # 5. Ensure default placeholder image exists
        media_dir = Path("media/products")
        media_dir.mkdir(parents=True, exist_ok=True)
        default_img = media_dir / "default_product.png"
        if not default_img.exists():
            # Copy one of existing images if available
            existing_imgs = list(media_dir.glob("*.jpg")) + list(media_dir.glob("*.webp"))
            if existing_imgs:
                shutil.copyfile(existing_imgs[0], default_img)

        # 6. Seed Products
        products_created = 0
        for pdata in PRODUCTS_DATA:
            seller = seller_map.get(pdata["seller"])
            category = cat_map.get(pdata["category"])
            if not seller or not category:
                continue

            product, created = Product.objects.get_or_create(
                product_name=pdata["name"],
                defaults={
                    "seller": seller,
                    "category": category,
                    "description": pdata["desc"],
                    "price": pdata["price"],
                    "stock_quantity": pdata["stock"],
                    "unit": pdata["unit"],
                    "image": pdata["image"],
                    "is_available": True,
                    "total_sold": pdata["sold"],
                },
            )
            if created:
                products_created += 1

        self.stdout.write(self.style.SUCCESS(f"Seeded {products_created} products (total: {Product.objects.count()})."))

        # 7. Seed Demo Orders if none exist
        if Order.objects.count() == 0 and buyer_map:
            buyer_suman = buyer_map.get("suman")
            all_prods = list(Product.objects.all()[:4])
            if buyer_suman and len(all_prods) >= 2:
                # Demo Order 1 (COD, Delivered)
                o1 = Order.objects.create(
                    buyer=buyer_suman,
                    total_amount=all_prods[0].price * 2 + all_prods[1].price * 1,
                    payment_method="cash_on_delivery",
                    payment_status="paid",
                    order_status="delivered",
                    delivery_name=buyer_suman.full_name,
                    delivery_phone=buyer_suman.phone,
                    delivery_city="Kathmandu",
                    delivery_address=buyer_suman.address,
                )
                OrderItem.objects.create(order=o1, product=all_prods[0], seller=all_prods[0].seller, quantity=2, price=all_prods[0].price)
                OrderItem.objects.create(order=o1, product=all_prods[1], seller=all_prods[1].seller, quantity=1, price=all_prods[1].price)

                # Demo Order 2 (eSewa, Confirmed)
                if len(all_prods) >= 3:
                    o2 = Order.objects.create(
                        buyer=buyer_suman,
                        total_amount=all_prods[2].price * 3,
                        payment_method="esewa",
                        payment_status="paid",
                        order_status="confirmed",
                        delivery_name=buyer_suman.full_name,
                        delivery_phone=buyer_suman.phone,
                        delivery_city="Kathmandu",
                        delivery_address=buyer_suman.address,
                        esewa_ref_id="ESEWA-DEMO-98231",
                    )
                    OrderItem.objects.create(order=o2, product=all_prods[2], seller=all_prods[2].seller, quantity=3, price=all_prods[2].price)

                self.stdout.write(self.style.SUCCESS("Seeded demo orders for testing."))

        self.stdout.write(self.style.SUCCESS("All seed data successfully generated!"))
