import json
import re
import secrets
import smtplib
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from urllib.parse import quote

import certifi
from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.http import HttpResponse, JsonResponse
from django.views.decorators.csrf import csrf_exempt
from pymongo import ASCENDING, MongoClient
from pymongo.errors import DuplicateKeyError, OperationFailure, PyMongoError

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
STRONG_PASSWORD_REGEX = re.compile(r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$")
PHONE_REGEX = re.compile(r"^\d{8,15}$")
POSTAL_CODE_REGEX = re.compile(r"^[A-Za-z0-9\-\s]{3,12}$")
DELIVERY_WINDOW_DAYS = 3
CANCEL_WINDOW_HOURS = 12

mongo_client = None

DEFAULT_CATALOG_PRODUCTS = [
    {
        "name": "Wireless Noise-Cancelling Headphones",
        "brand": "Sony",
        "category": "electronics",
        "price": 5999.80,
        "image": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=80",
        "rating": 4.8,
        "reviews": 128,
        "discount": 20,
    },
    {
        "name": "4K Action Camera Waterproof",
        "brand": "GoPro",
        "category": "electronics",
        "price": 2990.00,
        "image": "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=500&q=80",
        "rating": 4.5,
        "reviews": 85,
        "discount": 15,
    },
    {
        "name": "Bluetooth Portable Speaker",
        "brand": "JBL",
        "category": "electronics",
        "price": 1199.80,
        "image": "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=500&q=80",
        "rating": 4.2,
        "reviews": 340,
    },
    {
        "name": "65-inch 4K Smart TV",
        "brand": "Samsung",
        "category": "electronics",
        "price": 15980.00,
        "image": "https://images.unsplash.com/photo-1593784991095-a20506948430?w=500&q=80",
        "rating": 4.6,
        "reviews": 210,
        "discount": 25,
    },
    {
        "name": "VR Headset",
        "brand": "Oculus",
        "category": "electronics",
        "price": 5980.00,
        "image": "https://images.unsplash.com/photo-1622979135228-5b1ed3172c91?w=500&q=80",
        "rating": 4.7,
        "reviews": 150,
    },
    {
        "name": "Drone with 4K Camera",
        "brand": "DJI",
        "category": "electronics",
        "price": 17980.00,
        "image": "https://images.unsplash.com/photo-1507582020474-9a35b7d455d3?w=500&q=80",
        "rating": 4.8,
        "reviews": 95,
    },
    {
        "name": "Ultra-Slim Laptop 13-inch",
        "brand": "Dell",
        "category": "computers",
        "price": 19980.00,
        "image": "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=500&q=80",
        "rating": 4.7,
        "reviews": 210,
        "discount": 12,
    },
    {
        "name": "Mechanical Gaming Keyboard",
        "brand": "Razer",
        "category": "computers",
        "price": 1799.80,
        "image": "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=500&q=80",
        "rating": 4.8,
        "reviews": 455,
        "discount": 30,
    },
    {
        "name": "27-inch 4K Monitor",
        "brand": "LG",
        "category": "computers",
        "price": 6999.80,
        "image": "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=500&q=80",
        "rating": 4.6,
        "reviews": 112,
    },
    {
        "name": "Wireless Ergonomic Mouse",
        "brand": "Logitech",
        "category": "computers",
        "price": 900.00,
        "image": "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=500&q=80",
        "rating": 4.3,
        "reviews": 89,
        "discount": 28,
    },
    {
        "name": "External SSD 1TB",
        "brand": "Samsung",
        "category": "computers",
        "price": 2580.00,
        "image": "https://images.unsplash.com/photo-1628151016008-5491f6874e0f?w=500&q=80",
        "rating": 4.8,
        "reviews": 156,
        "discount": 40,
    },
    {
        "name": "Graphics Card RTX 4080",
        "brand": "NVIDIA",
        "category": "computers",
        "price": 23980.00,
        "image": "https://images.unsplash.com/photo-1591488320449-011701bb6704?w=500&q=80",
        "rating": 4.9,
        "reviews": 80,
    },
    {
        "name": "Classic Leather Watch",
        "brand": "Fossil",
        "category": "fashion",
        "price": 3980.00,
        "image": "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=500&q=80",
        "rating": 4.7,
        "reviews": 67,
        "discount": 35,
    },
    {
        "name": "Running Sneakers",
        "brand": "Nike",
        "category": "fashion",
        "price": 2400.00,
        "image": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&q=80",
        "rating": 4.8,
        "reviews": 450,
    },
    {
        "name": "Designer Sunglasses",
        "brand": "Ray-Ban",
        "category": "fashion",
        "price": 3000.00,
        "image": "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500&q=80",
        "rating": 4.4,
        "reviews": 45,
    },
    {
        "name": "Leather Backpack",
        "brand": "Herschel",
        "category": "fashion",
        "price": 1700.00,
        "image": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80",
        "rating": 4.5,
        "reviews": 78,
    },
    {
        "name": "Denim Jacket",
        "brand": "Levi's",
        "category": "fashion",
        "price": 1790.00,
        "image": "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=500&q=80",
        "rating": 4.6,
        "reviews": 120,
    },
    {
        "name": "Cotton Hoodie",
        "brand": "Champion",
        "category": "fashion",
        "price": 1100.00,
        "image": "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=500&q=80",
        "rating": 4.4,
        "reviews": 200,
    },
    {
        "name": "Modern Table Lamp",
        "brand": "Article",
        "category": "home-living",
        "price": 900.00,
        "image": "https://images.unsplash.com/photo-1507473888900-52e1adad54cd?w=500&q=80",
        "rating": 4.6,
        "reviews": 88,
    },
    {
        "name": "Luxury Bed Sheets",
        "brand": "Brooklinen",
        "category": "home-living",
        "price": 2980.00,
        "image": "https://images.unsplash.com/photo-1522771753035-7a5887592a84?w=500&q=80",
        "rating": 4.8,
        "reviews": 500,
        "discount": 25,
    },
    {
        "name": "Ceramic Vase Set",
        "brand": "West Elm",
        "category": "home-living",
        "price": 680.00,
        "image": "https://images.unsplash.com/photo-1612196808214-b7e239e5f6b7?w=500&q=80",
        "rating": 4.8,
        "reviews": 42,
    },
    {
        "name": "Velvet Accent Chair",
        "brand": "Wayfair",
        "category": "home-living",
        "price": 3780.00,
        "image": "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=500&q=80",
        "rating": 4.5,
        "reviews": 65,
        "discount": 15,
    },
    {
        "name": "Aromatherapy Diffuser",
        "brand": "Muji",
        "category": "home-living",
        "price": 790.00,
        "image": "https://images.unsplash.com/photo-1602928321679-560bb453f190?w=500&q=80",
        "rating": 4.6,
        "reviews": 120,
    },
    {
        "name": "Wall Art Abstract",
        "brand": "Society6",
        "category": "home-living",
        "price": 1500.00,
        "image": "https://images.unsplash.com/photo-1582201943021-e8e6444cf12d?w=500&q=80",
        "rating": 4.5,
        "reviews": 40,
    },
    {
        "name": "Luxury Face Cream",
        "brand": "La Mer",
        "category": "beauty",
        "price": 7000.00,
        "image": "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=500&q=80",
        "rating": 4.9,
        "reviews": 200,
        "discount": 10,
    },
    {
        "name": "Matte Lipstick Set",
        "brand": "MAC",
        "category": "beauty",
        "price": 900.00,
        "image": "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=500&q=80",
        "rating": 4.7,
        "reviews": 340,
    },
    {
        "name": "Organic Shampoo",
        "brand": "Aesop",
        "category": "beauty",
        "price": 700.00,
        "image": "https://images.unsplash.com/photo-1626015565561-bf96b7973c71?w=500&q=80",
        "rating": 4.5,
        "reviews": 110,
    },
    {
        "name": "Perfume Eau de Parfum",
        "brand": "Chanel",
        "category": "beauty",
        "price": 2700.00,
        "image": "https://images.unsplash.com/photo-1541643600914-78b084683601?w=500&q=80",
        "rating": 4.8,
        "reviews": 560,
    },
    {
        "name": "Vitamin C Brightening Serum",
        "brand": "The Ordinary",
        "category": "beauty",
        "price": 480.00,
        "image": "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=500&q=80",
        "rating": 4.7,
        "reviews": 982,
        "discount": 22,
    },
    {
        "name": "Hydrating Sheet Mask Pack",
        "brand": "Innisfree",
        "category": "beauty",
        "price": 380.00,
        "image": "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=500&q=80",
        "rating": 4.5,
        "reviews": 430,
        "discount": 15,
    },
    {
        "name": "Yoga Mat Non-Slip",
        "brand": "Lululemon",
        "category": "sports",
        "price": 1360.00,
        "image": "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=500&q=80",
        "rating": 4.9,
        "reviews": 800,
        "discount": 15,
    },
    {
        "name": "Adjustable Dumbbell Set",
        "brand": "Bowflex",
        "category": "sports",
        "price": 7980.00,
        "image": "https://images.unsplash.com/photo-1517963879433-6ad2b056d712?w=500&q=80",
        "rating": 4.8,
        "reviews": 220,
        "discount": 25,
    },
    {
        "name": "Dumbbell Set 20lbs",
        "brand": "Bowflex",
        "category": "sports",
        "price": 1199.80,
        "image": "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=500&q=80",
        "rating": 4.6,
        "reviews": 200,
    },
    {
        "name": "Hiking Backpack 40L",
        "brand": "Osprey",
        "category": "sports",
        "price": 2800.00,
        "image": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80",
        "rating": 4.8,
        "reviews": 150,
    },
    {
        "name": "Running Water Bottle",
        "brand": "Hydro Flask",
        "category": "sports",
        "price": 700.00,
        "image": "https://images.unsplash.com/photo-1602143407151-011141959809?w=500&q=80",
        "rating": 4.7,
        "reviews": 1200,
    },
    {
        "name": "Tennis Racket Pro",
        "brand": "Wilson",
        "category": "sports",
        "price": 3780.00,
        "image": "https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=500&q=80",
        "rating": 4.8,
        "reviews": 90,
    },
]


def build_catalog_product(name, brand, category, price, image, rating, reviews, discount=0):
    return {
        "name": name,
        "brand": brand,
        "category": category,
        "price": float(price),
        "image": image,
        "rating": float(rating),
        "reviews": int(reviews),
        "discount": int(discount),
    }


DEFAULT_CATALOG_PRODUCTS.extend(
    [
        build_catalog_product("Smart Home Hub Max", "Google", "electronics", 3490.00, "https://images.unsplash.com/photo-1512446816042-444d64126727?w=500&q=80", 4.6, 310, 12),
        build_catalog_product("Wireless Earbuds ANC", "Anker", "electronics", 2280.00, "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=500&q=80", 4.5, 520, 18),
        build_catalog_product("Portable Mini Projector", "Anker", "electronics", 6980.00, "https://images.unsplash.com/photo-1571415060716-baff5f717c37?w=500&q=80", 4.4, 129, 18),
        build_catalog_product("Gaming Console 500GB", "Sony", "electronics", 9980.00, "https://images.unsplash.com/photo-1481434051968-3796e772ea81?w=500&q=80", 4.8, 890, 0),
        build_catalog_product("Mirrorless Camera Kit", "Canon", "electronics", 21980.00, "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=500&q=80", 4.8, 92, 10),
        build_catalog_product("Bluetooth Party Speaker", "JBL", "electronics", 3799.80, "https://images.unsplash.com/photo-1589003077984-894e133dabab?w=500&q=80", 4.6, 311, 22),
        build_catalog_product("Air Purifier Pro", "Levoit", "electronics", 4580.00, "https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=500&q=80", 4.6, 364, 27),
        build_catalog_product("Apple Watch Series 9 GPS", "Apple", "electronics", 10580.00, "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=500&q=80", 4.8, 1200, 25),
        build_catalog_product("Apple AirPods Pro 2", "Apple", "electronics", 4980.00, "https://images.unsplash.com/photo-1603351154351-5cf23309275b?w=500&q=80", 5.0, 8500, 20),
        build_catalog_product("Digital Streaming Stick", "Roku", "electronics", 1890.00, "https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=500&q=80", 4.4, 267, 14),
        build_catalog_product("Smartphone Gimbal", "DJI", "electronics", 4290.00, "https://images.unsplash.com/photo-1516724562728-afc824a36e84?w=500&q=80", 4.5, 144, 8),
        build_catalog_product("Noise Isolation Microphone", "Blue", "electronics", 3180.00, "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=500&q=80", 4.7, 205, 16),
        build_catalog_product("Compact Soundbar", "Samsung", "electronics", 5590.00, "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=500&q=80", 4.6, 188, 11),
        build_catalog_product("Smart Display 10-inch", "Amazon", "electronics", 4680.00, "https://images.unsplash.com/photo-1519558260268-cde7e03a0152?w=500&q=80", 4.4, 273, 13),
        build_catalog_product("Convertible Laptop 14-inch", "HP", "computers", 18490.00, "https://images.unsplash.com/photo-1517336714739-489689fd1ca8?w=500&q=80", 4.6, 196, 9),
        build_catalog_product("USB-C Docking Station", "Belkin", "computers", 3290.00, "https://images.unsplash.com/photo-1588702547919-26089e690ecc?w=500&q=80", 4.5, 141, 17),
        build_catalog_product("Mechanical RGB Keyboard", "Corsair", "computers", 2190.00, "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=500&q=80", 4.7, 620, 21),
        build_catalog_product("Gaming Mouse Wireless", "Logitech", "computers", 1680.00, "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=500&q=80", 4.6, 337, 19),
        build_catalog_product("Ultrawide Curved Monitor", "LG", "computers", 11280.00, "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=500&q=80", 4.8, 124, 14),
        build_catalog_product("Mini PC Workstation", "Intel", "computers", 9480.00, "https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=500&q=80", 4.5, 84, 10),
        build_catalog_product("Wi-Fi 6 Router", "Asus", "computers", 3980.00, "https://images.unsplash.com/photo-1544197150-b99a580bb7f8?w=500&q=80", 4.5, 230, 0),
        build_catalog_product("Portable SSD 2TB", "SanDisk", "computers", 4890.00, "https://images.unsplash.com/photo-1628151016008-5491f6874e0f?w=500&q=80", 4.8, 211, 23),
        build_catalog_product("Laptop Stand Aluminum", "Twelve South", "computers", 780.00, "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=500&q=80", 4.4, 173, 15),
        build_catalog_product("Webcam Full HD", "Logitech", "computers", 1590.00, "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=500&q=80", 4.5, 412, 12),
        build_catalog_product("Office Chair Ergonomic", "Herman Miller", "computers", 12980.00, "https://images.unsplash.com/photo-1505843513577-22bb7d21e455?w=500&q=80", 4.7, 65, 7),
        build_catalog_product("Portable Monitor 15-inch", "Asus", "computers", 5980.00, "https://images.unsplash.com/photo-1546538915-a9e2c8d9d77e?w=500&q=80", 4.6, 154, 18),
        build_catalog_product("Graphics Tablet Pro", "Wacom", "computers", 7280.00, "https://images.unsplash.com/photo-1587614382346-4ec70e388b28?w=500&q=80", 4.8, 116, 9),
        build_catalog_product("Network Attached Storage", "Synology", "computers", 14800.00, "https://images.unsplash.com/photo-1563770660941-10a63607692e?w=500&q=80", 4.7, 74, 6),
        build_catalog_product("Summer Linen Shirt", "Zara", "fashion", 980.00, "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500&q=80", 4.3, 188, 20),
        build_catalog_product("Casual Chino Pants", "Uniqlo", "fashion", 1280.00, "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=500&q=80", 4.4, 243, 10),
        build_catalog_product("Leather Chelsea Boots", "Clarks", "fashion", 3980.00, "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=500&q=80", 4.7, 98, 14),
        build_catalog_product("Minimalist Wrist Wallet", "Bellroy", "fashion", 860.00, "https://images.unsplash.com/photo-1627123424574-724758594e93?w=500&q=80", 4.5, 164, 11),
        build_catalog_product("Classic White Sneakers", "Adidas", "fashion", 2580.00, "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&q=80", 4.8, 540, 32),
        build_catalog_product("Wool Blend Overcoat", "Mango", "fashion", 5980.00, "https://images.unsplash.com/photo-1544441893-675973e31985?w=500&q=80", 4.6, 72, 16),
        build_catalog_product("Pleated Midi Skirt", "H&M", "fashion", 1180.00, "https://images.unsplash.com/photo-1583496661160-fb5886a13d77?w=500&q=80", 4.2, 147, 12),
        build_catalog_product("Crossbody Everyday Bag", "Coach", "fashion", 4680.00, "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500&q=80", 4.7, 81, 15),
        build_catalog_product("Gold Hoop Earrings", "Swarovski", "fashion", 1480.00, "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500&q=80", 4.6, 132, 10),
        build_catalog_product("Travel Duffel Bag", "Herschel", "fashion", 2190.00, "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80", 4.5, 209, 13),
        build_catalog_product("Oversized Hoodie Premium", "Champion", "fashion", 1380.00, "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=500&q=80", 4.4, 320, 18),
        build_catalog_product("Polarized Aviator Glasses", "Ray-Ban", "fashion", 3290.00, "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500&q=80", 4.5, 103, 9),
        build_catalog_product("Weekend Denim Shirt", "Levi's", "fashion", 1590.00, "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=500&q=80", 4.5, 92, 15),
        build_catalog_product("Premium Silk Scarf", "Massimo Dutti", "fashion", 980.00, "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=500&q=80", 4.3, 67, 8),
        build_catalog_product("Oak Dining Chair", "IKEA", "home-living", 1890.00, "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=500&q=80", 4.5, 134, 12),
        build_catalog_product("Minimal Floor Lamp", "IKEA", "home-living", 1180.00, "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500&q=80", 4.4, 291, 18),
        build_catalog_product("Marble Side Table", "West Elm", "home-living", 2580.00, "https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?w=500&q=80", 4.6, 88, 9),
        build_catalog_product("Cozy Area Rug", "Ruggable", "home-living", 3390.00, "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=500&q=80", 4.7, 143, 14),
        build_catalog_product("Ceramic Dinner Set", "Crate & Barrel", "home-living", 1480.00, "https://images.unsplash.com/photo-1464306076886-da185f6a9d05?w=500&q=80", 4.5, 119, 11),
        build_catalog_product("Indoor Olive Tree", "The Sill", "home-living", 980.00, "https://images.unsplash.com/photo-1520412099551-62b6bafeb5bb?w=500&q=80", 4.7, 300, 0),
        build_catalog_product("Bamboo Laundry Basket", "Muji", "home-living", 620.00, "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=500&q=80", 4.3, 96, 7),
        build_catalog_product("Luxury Candle Set", "Diptyque", "home-living", 2290.00, "https://images.unsplash.com/photo-1603006905003-be475563bc59?w=500&q=80", 4.8, 75, 10),
        build_catalog_product("Kitchen Knife Block", "Zwilling", "home-living", 2890.00, "https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?w=500&q=80", 4.6, 82, 13),
        build_catalog_product("Air Humidifier", "Philips", "home-living", 1980.00, "https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=500&q=80", 4.5, 151, 17),
        build_catalog_product("Bathroom Towel Set", "Brooklinen", "home-living", 890.00, "https://images.unsplash.com/photo-1616628182509-6c0d5f58a2c8?w=500&q=80", 4.4, 203, 16),
        build_catalog_product("Decorative Mirror Round", "Article", "home-living", 1780.00, "https://images.unsplash.com/photo-1618219740975-d40978bb7378?w=500&q=80", 4.5, 66, 8),
        build_catalog_product("Storage Basket Woven", "Target", "home-living", 340.00, "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=500&q=80", 4.2, 140, 10),
        build_catalog_product("Glass Storage Jars Set", "OXO", "home-living", 720.00, "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=500&q=80", 4.4, 118, 9),
        build_catalog_product("Niacinamide Serum", "The Ordinary", "beauty", 520.00, "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=500&q=80", 4.8, 740, 18),
        build_catalog_product("Hydrating Face Cleanser", "CeraVe", "beauty", 460.00, "https://images.unsplash.com/photo-1556228578-dd6f9a4d6c50?w=500&q=80", 4.7, 530, 12),
        build_catalog_product("SPF 50 Sun Cream", "La Roche-Posay", "beauty", 680.00, "https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=500&q=80", 4.8, 401, 10),
        build_catalog_product("Overnight Repair Mask", "Laneige", "beauty", 920.00, "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=500&q=80", 4.6, 244, 14),
        build_catalog_product("Facial Roller Rose Quartz", "Sephora", "beauty", 390.00, "https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?w=500&q=80", 4.3, 122, 9),
        build_catalog_product("Body Lotion Shea Butter", "L'Occitane", "beauty", 740.00, "https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?w=500&q=80", 4.5, 192, 11),
        build_catalog_product("Volumizing Mascara", "Maybelline", "beauty", 320.00, "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=500&q=80", 4.4, 617, 20),
        build_catalog_product("Matte Foundation", "Fenty Beauty", "beauty", 1250.00, "https://images.unsplash.com/photo-1631730486572-2266c7a2c4b9?w=500&q=80", 4.6, 211, 13),
        build_catalog_product("Luxury Perfume Gift Set", "Dior", "beauty", 3980.00, "https://images.unsplash.com/photo-1541643600914-78b084683601?w=500&q=80", 4.8, 173, 7),
        build_catalog_product("Hair Dryer Ionic", "Dyson", "beauty", 17980.00, "https://images.unsplash.com/photo-1522337660859-02fbefca4702?w=500&q=80", 4.9, 88, 5),
        build_catalog_product("Nail Polish Essentials", "OPI", "beauty", 560.00, "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=500&q=80", 4.5, 302, 16),
        build_catalog_product("Perfumed Hand Cream", "Chanel", "beauty", 980.00, "https://images.unsplash.com/photo-1619451334792-150fd785ee74?w=500&q=80", 4.4, 91, 8),
        build_catalog_product("Cleansing Balm Melt", "Clinique", "beauty", 840.00, "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=500&q=80", 4.6, 174, 10),
        build_catalog_product("Lip Oil Hydration", "Dior", "beauty", 990.00, "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=500&q=80", 4.5, 138, 12),
        build_catalog_product("Resistance Bands Set", "Nike", "sports", 620.00, "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=500&q=80", 4.5, 280, 15),
        build_catalog_product("Foam Roller Recovery", "TriggerPoint", "sports", 780.00, "https://images.unsplash.com/photo-1518611012118-696072aa579a?w=500&q=80", 4.6, 172, 11),
        build_catalog_product("Indoor Cycling Bike", "Peloton", "sports", 25980.00, "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=500&q=80", 4.8, 63, 6),
        build_catalog_product("Training Gloves Pro", "Under Armour", "sports", 480.00, "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=500&q=80", 4.3, 145, 12),
        build_catalog_product("Camping Tent 4-Person", "Coleman", "sports", 4980.00, "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=500&q=80", 4.7, 119, 14),
        build_catalog_product("Trail Running Shoes", "Salomon", "sports", 3290.00, "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&q=80", 4.8, 214, 10),
        build_catalog_product("Fitness Tracker Band", "Fitbit", "sports", 2580.00, "https://images.unsplash.com/photo-1576243345690-4e4b79b63288?w=500&q=80", 4.6, 701, 20),
        build_catalog_product("Adjustable Kettlebell", "Bowflex", "sports", 4680.00, "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=500&q=80", 4.7, 159, 17),
        build_catalog_product("Basketball Official Size", "Spalding", "sports", 540.00, "https://images.unsplash.com/photo-1546519638-68e109498ffc?w=500&q=80", 4.4, 355, 9),
        build_catalog_product("Yoga Block Pair", "Gaiam", "sports", 320.00, "https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=500&q=80", 4.5, 228, 8),
        build_catalog_product("Treadmill Foldable", "NordicTrack", "sports", 22980.00, "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=500&q=80", 4.7, 71, 12),
        build_catalog_product("Swimming Goggles Anti-Fog", "Speedo", "sports", 380.00, "https://images.unsplash.com/photo-1438029071396-1e831a7fa6d8?w=500&q=80", 4.3, 194, 7),
        build_catalog_product("Camping Lantern LED", "Coleman", "sports", 460.00, "https://images.unsplash.com/photo-1522163182402-834f871fd851?w=500&q=80", 4.4, 166, 10),
        build_catalog_product("Protein Shaker Bottle", "BlenderBottle", "sports", 260.00, "https://images.unsplash.com/photo-1602143407151-011141959809?w=500&q=80", 4.2, 412, 6),
    ]
)


FLASH_DEAL_DISCOUNTS = {
    ("Apple Watch Series 9 GPS", "electronics"): 25,
    ("Apple AirPods Pro 2", "electronics"): 20,
    ("Wireless Noise-Cancelling Headphones", "electronics"): 20,
    ("4K Action Camera Waterproof", "electronics"): 15,
    ("65-inch 4K Smart TV", "electronics"): 25,
    ("Bluetooth Party Speaker", "electronics"): 22,
    ("Portable Mini Projector", "electronics"): 18,
    ("Air Purifier Pro", "electronics"): 27,
    ("Ultra-Slim Laptop 13-inch", "computers"): 12,
    ("Mechanical Gaming Keyboard", "computers"): 30,
    ("Wireless Ergonomic Mouse", "computers"): 28,
    ("External SSD 1TB", "computers"): 40,
    ("Classic Leather Watch", "fashion"): 35,
    ("Velvet Accent Chair", "home-living"): 15,
    ("Luxury Bed Sheets", "home-living"): 25,
    ("Luxury Face Cream", "beauty"): 10,
    ("Vitamin C Brightening Serum", "beauty"): 22,
    ("Hydrating Sheet Mask Pack", "beauty"): 15,
    ("Yoga Mat Non-Slip", "sports"): 15,
    ("Adjustable Dumbbell Set", "sports"): 25,
    ("Fitness Tracker Band", "sports"): 20,
}


def normalize_catalog_product(item):
    normalized_item = dict(item)
    key = (normalized_item.get("name"), normalized_item.get("category"))
    normalized_item["discount"] = int(FLASH_DEAL_DISCOUNTS.get(key, 0))
    normalized_item["isFlashDeal"] = key in FLASH_DEAL_DISCOUNTS
    return normalized_item


DEFAULT_CATALOG_PRODUCTS = [normalize_catalog_product(item) for item in DEFAULT_CATALOG_PRODUCTS]


def parse_json(request):
    try:
        return json.loads(request.body.decode("utf-8") or "{}")
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None


def is_expired(expires_at):
    if not isinstance(expires_at, datetime):
        return True

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    return datetime.now(timezone.utc) > expires_at


def users_collection():
    global mongo_client
    if mongo_client is None:
        mongo_client = MongoClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=8000,
            tls=True,
            tlsCAFile=certifi.where(),
        )

    db = mongo_client[settings.MONGODB_DB]
    collection = db["users"]
    collection.create_index([("email", ASCENDING)], unique=True)
    return collection


def reset_tokens_collection():
    global mongo_client
    if mongo_client is None:
        mongo_client = MongoClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=8000,
            tls=True,
            tlsCAFile=certifi.where(),
        )

    db = mongo_client[settings.MONGODB_DB]
    collection = db["password_reset_tokens"]
    collection.create_index([("email", ASCENDING)], unique=True)
    collection.create_index([("expiresAt", ASCENDING)], expireAfterSeconds=0)
    return collection


def products_collection():
    global mongo_client
    if mongo_client is None:
        mongo_client = MongoClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=8000,
            tls=True,
            tlsCAFile=certifi.where(),
        )

    db = mongo_client[settings.MONGODB_DB]
    collection = db["products"]
    collection.create_index([("category", ASCENDING)])
    collection.create_index([("name", ASCENDING)])
    return collection


def cart_items_collection():
    global mongo_client
    if mongo_client is None:
        mongo_client = MongoClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=8000,
            tls=True,
            tlsCAFile=certifi.where(),
        )

    db = mongo_client[settings.MONGODB_DB]
    collection = db["cart_items"]
    collection.create_index([("email", ASCENDING)])
    collection.create_index([("email", ASCENDING), ("name", ASCENDING)], unique=True)
    return collection


def orders_collection():
    global mongo_client
    if mongo_client is None:
        mongo_client = MongoClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=8000,
            tls=True,
            tlsCAFile=certifi.where(),
        )

    db = mongo_client[settings.MONGODB_DB]
    collection = db["orders"]
    collection.create_index([("orderNumber", ASCENDING)], unique=True)
    collection.create_index([("email", ASCENDING)])
    collection.create_index([("createdAt", ASCENDING)])
    return collection


_catalog_seeded = False

def seed_catalog_if_empty():
    global _catalog_seeded
    if _catalog_seeded:
        return
    _catalog_seeded = True
    collection = products_collection()
    now = datetime.now(timezone.utc)

    existing = {
        (doc.get("name"), doc.get("category"))
        for doc in collection.find({}, {"name": 1, "category": 1, "_id": 0})
        if doc.get("name") and doc.get("category")
    }

    to_insert = []
    for item in DEFAULT_CATALOG_PRODUCTS:
        key = (item["name"], item["category"])
        normalized_fields = {
            "name": item["name"],
            "brand": item["brand"],
            "category": item["category"],
            "price": float(item["price"]),
            "image": item["image"],
            "rating": float(item.get("rating", 0)),
            "reviews": int(item.get("reviews", 0)),
            "discount": int(item.get("discount", 0)) if item.get("discount") else 0,
            "isFlashDeal": bool(item.get("isFlashDeal")),
            "updatedAt": now,
        }
        if key in existing:
            collection.update_one(
                {"name": item["name"], "category": item["category"]},
                {"$set": normalized_fields},
            )
            continue
        to_insert.append(
            {
                **normalized_fields,
                "createdAt": now,
            }
        )

    if to_insert:
        collection.insert_many(to_insert)


def to_category_label(category_slug):
    if category_slug == "home-living":
        return "Home & Living"
    if category_slug == "sports":
        return "Sports & Outdoors"
    return category_slug.replace("-", " ").title()


def build_product_description(product):
    name = product.get("name", "This product")
    brand = product.get("brand", "Cairo Cart")
    category = product.get("category", "")

    description_map = {
        "electronics": f"{name} by {brand} delivers dependable everyday performance with a polished design, strong connectivity, and a premium feel for users who want reliable modern tech.",
        "computers": f"{name} from {brand} is built for smooth multitasking, focused productivity, and dependable long-session performance whether you are working, studying, or creating.",
        "fashion": f"{name} from {brand} combines comfort, fit, and a refined look so you can wear it confidently across everyday use and more polished occasions.",
        "home-living": f"{name} by {brand} brings practical function and elevated style into your space with thoughtful materials, durable construction, and everyday usability.",
        "beauty": f"{name} from {brand} is designed to make daily care simple, effective, and enjoyable with a formula and finish that fit naturally into a consistent routine.",
        "sports": f"{name} by {brand} is made for active routines with durable materials, performance-focused comfort, and dependable use during training and movement.",
    }
    return description_map.get(category, f"{name} from {brand} gives you dependable value, practical quality, and a product experience designed around everyday use.")


def generate_stock_quantity(product):
    seed_value = sum(ord(character) for character in f"{product.get('name', '')}:{product.get('brand', '')}")
    return seed_value % 17


def build_product_reviews(product):
    reviewer_names = ["Maya", "Omar", "Nour", "Youssef", "Salma"]
    review_templates = [
        "Excellent quality and exactly what I expected.",
        "Very good value for the price and the finish feels premium.",
        "The product arrived quickly and performs really well in daily use.",
        "I compared several options and this was the right choice for me.",
        "Reliable so far and I would recommend it to other shoppers.",
    ]
    rating = float(product.get("rating", 4.5))
    category_label = to_category_label(product.get("category", "product")).lower()
    review_list = []

    for index in range(3):
        review_rating = max(4.0, min(5.0, round(rating - (index * 0.1), 1)))
        review_list.append(
            {
                "author": reviewer_names[index],
                "rating": review_rating,
                "title": f"Great {category_label} purchase",
                "comment": review_templates[index],
                "date": f"2026-04-{12 - index:02d}",
            }
        )
    return review_list


def build_product_detail_payload(product):
    stock_quantity = int(product.get("stockQuantity", generate_stock_quantity(product)))
    discount = int(product.get("discount", 0) or 0)
    base_price = float(product.get("price", 0))
    final_price = round(base_price * (1 - (discount / 100)), 2) if discount and discount < 100 else base_price
    old_price = base_price if discount and discount < 100 else final_price
    review_list = build_product_reviews(product)

    return {
        "name": product.get("name", ""),
        "brand": product.get("brand", ""),
        "category": product.get("category", ""),
        "price": final_price,
        "oldPrice": old_price,
        "discount": discount,
        "image": product.get("image", ""),
        "rating": float(product.get("rating", 0)),
        "reviews": int(product.get("reviews", 0)),
        "description": product.get("description") or build_product_description(product),
        "stockQuantity": stock_quantity,
        "stockStatus": "In Stock" if stock_quantity > 0 else "Out of Stock",
        "reviewList": review_list,
    }


def build_cart_response(email):
    items = list(
        cart_items_collection().find(
            {"email": email},
            {"_id": 0, "name": 1, "price": 1, "image": 1, "category": 1, "quantity": 1, "brand": 1},
        )
    )
    total_items = sum(int(item.get("quantity", 0)) for item in items)
    return {"items": items, "count": total_items}


def luhn_is_valid(card_number):
    digits = [int(char) for char in card_number if char.isdigit()]
    if len(digits) < 13:
        return False

    checksum = 0
    parity = len(digits) % 2
    for index, digit in enumerate(digits):
        if index % 2 == parity:
            digit *= 2
            if digit > 9:
                digit -= 9
        checksum += digit
    return checksum % 10 == 0


def normalize_card_number(card_number):
    return re.sub(r"[^\d]", "", str(card_number or ""))


def mask_card_number(card_number):
    clean_card_number = normalize_card_number(card_number)
    return f"**** **** **** {clean_card_number[-4:]}" if len(clean_card_number) >= 4 else "****"


def detect_card_brand(card_number):
    clean_card_number = normalize_card_number(card_number)
    if clean_card_number.startswith("4"):
        return "Visa"
    if clean_card_number[:2] in {"51", "52", "53", "54", "55"}:
        return "Mastercard"
    if clean_card_number.startswith(("34", "37")):
        return "American Express"
    return "Card"


def generate_order_number():
    return f"ORD-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{secrets.token_hex(3).upper()}"


def calculate_pricing(subtotal):
    shipping = 0.0
    tax = round(float(subtotal) * 0.07, 2)
    total = round(float(subtotal) + shipping + tax, 2)
    return {
        "subtotal": round(float(subtotal), 2),
        "shipping": shipping,
        "tax": tax,
        "total": total,
    }


def get_checkout_source_items(email, items):
    if isinstance(items, list) and items:
        return items

    if email and EMAIL_REGEX.match(email):
        stored = list(
            cart_items_collection().find(
                {"email": email},
                {"_id": 0, "name": 1, "quantity": 1, "category": 1, "price": 1, "image": 1, "brand": 1},
            )
        )
        if stored:
            return stored

    return []


def build_checkout_summary(items):
    seed_catalog_if_empty()
    source_items = items if isinstance(items, list) else []
    if not source_items:
        raise ValueError("Your cart is empty.")

    normalized_items = []
    subtotal = 0.0

    for raw_item in source_items:
        name = str(raw_item.get("name", "")).strip()
        category = str(raw_item.get("category", "")).strip().lower()
        brand = str(raw_item.get("brand", "")).strip()
        image = str(raw_item.get("image", "")).strip()
        try:
            quantity = int(raw_item.get("quantity", 0) or 0)
        except (TypeError, ValueError):
            quantity = 0
        try:
            fallback_price = float(raw_item.get("price", 0) or 0)
        except (TypeError, ValueError):
            fallback_price = 0.0

        if not name or quantity <= 0:
            continue

        product = products_collection().find_one(
            {"name": name, **({"category": category} if category else {})},
            {"_id": 0, "name": 1, "brand": 1, "category": 1, "price": 1, "image": 1, "discount": 1},
        )
        if product:
            unit_price = float(product.get("price", 0))
            discount = int(product.get("discount", 0) or 0)
            if discount:
                unit_price = round(unit_price * (1 - (discount / 100)), 2)
            resolved_name = product.get("name", name)
            resolved_brand = product.get("brand", brand)
            resolved_category = product.get("category", category)
            resolved_image = product.get("image", image)
        else:
            if fallback_price <= 0:
                raise ValueError(f"{name} is no longer available.")
            unit_price = fallback_price
            resolved_name = name
            resolved_brand = brand
            resolved_category = category
            resolved_image = image

        line_total = round(unit_price * quantity, 2)
        subtotal += line_total
        normalized_items.append(
            {
                "name": resolved_name,
                "brand": resolved_brand,
                "category": resolved_category,
                "image": resolved_image,
                "quantity": quantity,
                "price": unit_price,
                "lineTotal": line_total,
            }
        )

    if not normalized_items:
        raise ValueError("Your cart is empty.")

    totals = calculate_pricing(subtotal)
    return {
        "items": normalized_items,
        "count": sum(int(item.get("quantity", 0)) for item in normalized_items),
        **totals,
    }


def build_order_response(order_doc):
    shipping_address = order_doc.get("shippingAddress", {})
    payment = order_doc.get("payment", {})
    created_at = normalize_utc_datetime(order_doc.get("createdAt"))
    cancelled_at = normalize_utc_datetime(order_doc.get("cancelledAt"))
    timeline = build_order_timeline(order_doc)

    return {
        "order": {
            "id": order_doc.get("id") or order_doc.get("orderNumber", ""),
            "orderNumber": order_doc.get("orderNumber", ""),
            "status": timeline["status"],
            "createdAt": created_at.isoformat() if isinstance(created_at, datetime) else "",
            "cancelledAt": cancelled_at.isoformat() if isinstance(cancelled_at, datetime) else "",
            "customer": {
                "fullName": order_doc.get("fullName", ""),
                "email": order_doc.get("email", ""),
                "phone": order_doc.get("phone", ""),
            },
            "shippingAddress": {
                "addressLine1": shipping_address.get("addressLine1", ""),
                "city": shipping_address.get("city", ""),
                "postalCode": shipping_address.get("postalCode", ""),
                "country": shipping_address.get("country", ""),
            },
            "payment": {
                "method": payment.get("method", "card"),
                "cardholderName": payment.get("cardholderName", ""),
                "cardBrand": payment.get("cardBrand", ""),
                "maskedCardNumber": payment.get("maskedCardNumber", ""),
            },
            "items": order_doc.get("items", []),
            "subtotal": float(order_doc.get("subtotal", 0)),
            "shipping": float(order_doc.get("shipping", 0)),
            "tax": float(order_doc.get("tax", 0)),
            "total": float(order_doc.get("total", 0)),
            "timeline": timeline,
        }
    }


def normalize_utc_datetime(value):
    if not isinstance(value, datetime):
        return value

    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def build_order_timeline(order_doc):
    created_at = normalize_utc_datetime(order_doc.get("createdAt"))
    cancelled_at = normalize_utc_datetime(order_doc.get("cancelledAt"))
    stored_status = str(order_doc.get("status", "")).strip() or "Processing"
    now = datetime.now(timezone.utc)

    if not isinstance(created_at, datetime):
        return {
            "status": "Processing",
            "statusCaption": "Order timeline is unavailable right now.",
            "stepIndex": 2,
            "expectedDeliveryAt": "",
            "cancelUntil": "",
            "canCancel": False,
            "deliveryWindowDays": DELIVERY_WINDOW_DAYS,
            "cancelWindowHours": CANCEL_WINDOW_HOURS,
        }

    expected_delivery_at = created_at + timedelta(days=DELIVERY_WINDOW_DAYS)
    cancel_until = created_at + timedelta(hours=CANCEL_WINDOW_HOURS)
    day_one = created_at + timedelta(days=1)
    day_two = created_at + timedelta(days=2)

    if stored_status.lower() == "cancelled":
        return {
            "status": "Cancelled",
            "statusCaption": "This order was cancelled before shipment.",
            "stepIndex": 0,
            "expectedDeliveryAt": expected_delivery_at.isoformat(),
            "cancelUntil": cancel_until.isoformat(),
            "canCancel": False,
            "deliveryWindowDays": DELIVERY_WINDOW_DAYS,
            "cancelWindowHours": CANCEL_WINDOW_HOURS,
        }

    if now >= expected_delivery_at:
        status = "Delivered"
        caption = "The 3-day delivery window has completed for this order."
        step_index = 4
    elif now >= day_two:
        status = "In Transit"
        caption = "Your package is moving toward the delivery address."
        step_index = 3
    elif now >= day_one:
        status = "Processing"
        caption = "Your order is being prepared carefully for dispatch."
        step_index = 2
    else:
        status = "Order Confirmed"
        caption = "Your order has been received and the 3-day delivery timer started at the order time."
        step_index = 1

    can_cancel = now < cancel_until

    return {
        "status": status,
        "statusCaption": caption,
        "stepIndex": step_index,
        "expectedDeliveryAt": expected_delivery_at.isoformat(),
        "cancelUntil": cancel_until.isoformat(),
        "canCancel": can_cancel,
        "deliveryWindowDays": DELIVERY_WINDOW_DAYS,
        "cancelWindowHours": CANCEL_WINDOW_HOURS,
    }


def validate_checkout_payload(payload):
    field_errors = {}

    payment_method = str(payload.get("paymentMethod", "card")).strip().lower()
    full_name = str(payload.get("fullName", "")).strip()
    email = str(payload.get("email", "")).strip().lower()
    phone = str(payload.get("phone", "")).strip()
    address_line_1 = str(payload.get("addressLine1", "")).strip()
    city = str(payload.get("city", "")).strip()
    postal_code = str(payload.get("postalCode", "")).strip()
    country = str(payload.get("country", "")).strip()
    cardholder_name = str(payload.get("cardholderName", "")).strip()
    card_number = normalize_card_number(payload.get("cardNumber", ""))
    expiry_month_raw = str(payload.get("expiryMonth", "")).strip()
    expiry_year_raw = str(payload.get("expiryYear", "")).strip()
    cvv = re.sub(r"[^\d]", "", str(payload.get("cvv", "")).strip())

    if not full_name:
        field_errors["fullName"] = "Full name is required."
    if not email:
        field_errors["email"] = "Email address is required."
    elif not EMAIL_REGEX.match(email):
        field_errors["email"] = "Enter a valid email address."
    if not phone:
        field_errors["phone"] = "Phone number is required."
    elif not PHONE_REGEX.match(phone):
        field_errors["phone"] = "Phone number must contain 8 to 15 digits."
    if not address_line_1:
        field_errors["addressLine1"] = "Address line is required."
    if not city:
        field_errors["city"] = "City is required."
    if not postal_code:
        field_errors["postalCode"] = "Postal code is required."
    elif not POSTAL_CODE_REGEX.match(postal_code):
        field_errors["postalCode"] = "Enter a valid postal code."
    if not country:
        field_errors["country"] = "Country is required."

    if payment_method not in {"card", "cash_on_delivery"}:
        field_errors["paymentMethod"] = "Please choose a valid payment method."

    expiry_month = None
    expiry_year = None

    if payment_method == "card":
        if not cardholder_name:
            field_errors["cardholderName"] = "Cardholder name is required."
        if not card_number:
            field_errors["cardNumber"] = "Card number is required."
        elif len(card_number) < 13 or len(card_number) > 19 or not luhn_is_valid(card_number):
            field_errors["cardNumber"] = "Enter a valid card number."

        if not expiry_month_raw:
            field_errors["expiryMonth"] = "Expiry month is required."
        if not expiry_year_raw:
            field_errors["expiryYear"] = "Expiry year is required."

        if expiry_month_raw:
            try:
                expiry_month = int(expiry_month_raw)
                if expiry_month < 1 or expiry_month > 12:
                    field_errors["expiryMonth"] = "Expiry month must be between 1 and 12."
            except ValueError:
                field_errors["expiryMonth"] = "Expiry month must be numeric."

        if expiry_year_raw:
            try:
                expiry_year = int(expiry_year_raw)
                if expiry_year < 100:
                    expiry_year += 2000
            except ValueError:
                field_errors["expiryYear"] = "Expiry year must be numeric."

        if expiry_month and expiry_year:
            now = datetime.now(timezone.utc)
            current_year = now.year
            current_month = now.month
            if expiry_year < current_year or (expiry_year == current_year and expiry_month < current_month):
                field_errors["expiryYear"] = "Card expiry date has passed."

        if not cvv:
            field_errors["cvv"] = "CVV is required."
        elif len(cvv) not in {3, 4}:
            field_errors["cvv"] = "CVV must be 3 or 4 digits."

    return {
        "fieldErrors": field_errors,
        "paymentMethod": payment_method,
        "fullName": full_name,
        "email": email,
        "phone": phone,
        "addressLine1": address_line_1,
        "city": city,
        "postalCode": postal_code,
        "country": country,
        "cardholderName": cardholder_name,
        "cardNumber": card_number,
        "expiryMonth": expiry_month,
        "expiryYear": expiry_year,
        "cvv": cvv,
    }


def simulate_payment_gateway(card_number):
    if normalize_card_number(card_number).endswith("0000"):
        return False, "Transaction was declined by the payment gateway. Please try another card."
    return True, ""


def mongo_error_response(error, action):
    error_text = str(error)
    if isinstance(error, OperationFailure) and error.code == 13:
        return JsonResponse(
            {
                "message": "MongoDB is connected but not authorized to access this database. Update MONGODB_URI with valid credentials."
            },
            status=500,
        )

    if "SSL handshake failed" in error_text or "TLS" in error_text:
        return JsonResponse(
            {
                "message": "Backend cannot complete secure TLS connection to MongoDB Atlas. Check Atlas Network Access and local firewall/proxy settings."
            },
            status=500,
        )

    fallback = {
        "signup": "Unable to create account right now.",
        "signin": "Unable to sign in right now.",
        "reset": "Unable to process password reset right now.",
        "checkout": "Unable to process checkout right now.",
        "order": "Unable to load order right now.",
    }
    return JsonResponse({"message": fallback.get(action, "Unexpected server error.")}, status=500)


def send_password_reset_email(target_email, otp_code):
    reset_link = f"{settings.RESET_LINK_BASE}?email={quote(target_email)}"
    message = EmailMessage()
    message["Subject"] = "Cairo Cart Password Reset"
    message["From"] = settings.FROM_EMAIL
    message["To"] = target_email
    message.set_content(
        (
            f"We received a password reset request for your Cairo Cart account.\n\n"
            f"One-time code: {otp_code}\n"
            f"This code expires in {settings.RESET_OTP_TTL_MINUTES} minutes.\n\n"
            f"Reset page: {reset_link}\n\n"
            "If you did not request this reset, you can ignore this email."
        )
    )

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
        if settings.SMTP_USE_TLS:
            smtp.starttls()
        if settings.SMTP_USER and settings.SMTP_PASSWORD:
            smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        smtp.send_message(message)


def api_index(request):
    if request.method != "GET":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    get_endpoints = [
        ("GET", "/api/health", "Health check"),
        ("GET", "/api/catalog/categories", "List catalog categories"),
        ("GET", "/api/catalog/products?limit=6", "List catalog products"),
    ]
    post_endpoints = [
        ("POST", "/api/auth/signup", "Create account"),
        ("POST", "/api/auth/signin", "Login endpoint"),
        ("POST", "/api/auth/password-reset/request", "Request password reset"),
        ("POST", "/api/auth/password-reset/verify-otp", "Verify reset OTP"),
        ("POST", "/api/auth/password-reset/confirm", "Confirm password reset"),
    ]
    get_items = "".join(
        f'<li><strong>{method}</strong> <a href="{path}">{path}</a> - {description}</li>'
        for method, path, description in get_endpoints
    )
    post_items = "".join(
        f"<li><strong>{method}</strong> <code>{path}</code> - {description}</li>"
        for method, path, description in post_endpoints
    )
    html = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Cairo Cart API</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body {{
      font-family: Arial, sans-serif;
      margin: 2rem;
      line-height: 1.5;
      color: #1f2937;
    }}
    code {{
      background: #f3f4f6;
      padding: 0.15rem 0.35rem;
      border-radius: 4px;
    }}
    .grid {{
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1rem;
      margin-top: 1.5rem;
    }}
    .card {{
      border: 1px solid #d1d5db;
      border-radius: 10px;
      padding: 1rem;
      background: #ffffff;
    }}
    label {{
      display: block;
      font-weight: 600;
      margin: 0.75rem 0 0.35rem;
    }}
    input {{
      width: 100%;
      box-sizing: border-box;
      padding: 0.6rem 0.7rem;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
    }}
    button {{
      margin-top: 1rem;
      padding: 0.7rem 1rem;
      border: 0;
      border-radius: 8px;
      background: #0f766e;
      color: #fff;
      cursor: pointer;
      font-weight: 700;
    }}
    pre {{
      background: #111827;
      color: #f9fafb;
      padding: 0.75rem;
      border-radius: 8px;
      overflow: auto;
      min-height: 96px;
    }}
    a {{
      color: #0f766e;
    }}
  </style>
</head>
<body>
  <h1>Cairo Cart API is running</h1>
  <p>Open this page in the browser proxied through ZAP. Clicking a POST URL directly sends <code>GET</code> and returns <code>405</code>, so use the forms below for real signup and signin requests. The test forms intentionally use plain text inputs so the browser does not block security test payloads before they reach the API.</p>

  <h2>GET endpoints</h2>
  <ul>{get_items}</ul>

  <h2>POST endpoints</h2>
  <ul>{post_items}</ul>

  <div class="grid">
    <section class="card">
      <h2>Signup test</h2>
      <form id="signup-form">
        <label for="signup-name">Full name</label>
        <input id="signup-name" name="fullName" type="text" value="ZAP Test User" required>
        <label for="signup-email">Email</label>
        <input id="signup-email" name="email" type="text" value="zap.test@example.com" required>
        <label for="signup-password">Password</label>
        <input id="signup-password" name="password" type="text" value="Test@1234" required>
        <button type="submit">POST /api/auth/signup</button>
      </form>
      <pre id="signup-result">Waiting...</pre>
    </section>

    <section class="card">
      <h2>Signin test</h2>
      <form id="signin-form">
        <label for="signin-email">Email</label>
        <input id="signin-email" name="email" type="text" value="zap.test@example.com" required>
        <label for="signin-password">Password</label>
        <input id="signin-password" name="password" type="text" value="Test@1234" required>
        <button type="submit">POST /api/auth/signin</button>
      </form>
      <pre id="signin-result">Waiting...</pre>
    </section>
  </div>

  <script>
    async function postJson(url, payload, outputId) {{
      const output = document.getElementById(outputId);
      output.textContent = "Loading...";
      try {{
        const response = await fetch(url, {{
          method: "POST",
          headers: {{
            "Content-Type": "application/json"
          }},
          body: JSON.stringify(payload)
        }});
        const data = await response.json().catch(() => ({{ message: "Non-JSON response" }}));
        output.textContent = JSON.stringify({{
          status: response.status,
          ok: response.ok,
          data: data
        }}, null, 2);
      }} catch (error) {{
        output.textContent = JSON.stringify({{
          error: String(error)
        }}, null, 2);
      }}
    }}

    document.getElementById("signup-form").addEventListener("submit", function (event) {{
      event.preventDefault();
      postJson("/api/auth/signup", {{
        fullName: document.getElementById("signup-name").value,
        email: document.getElementById("signup-email").value,
        password: document.getElementById("signup-password").value
      }}, "signup-result");
    }});

    document.getElementById("signin-form").addEventListener("submit", function (event) {{
      event.preventDefault();
      postJson("/api/auth/signin", {{
        email: document.getElementById("signin-email").value,
        password: document.getElementById("signin-password").value
      }}, "signin-result");
    }});
  </script>
</body>
</html>"""
    return HttpResponse(html, content_type="text/html; charset=utf-8")


def favicon(request):
    return HttpResponse(status=204)


def health(request):
    if request.method != "GET":
        return JsonResponse({"message": "Method not allowed."}, status=405)
    return JsonResponse({"status": "ok"})


@csrf_exempt
def signup(request):
    if request.method != "POST":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    payload = parse_json(request)
    if payload is None:
        return JsonResponse({"message": "Invalid JSON body."}, status=400)

    full_name = str(payload.get("fullName", "")).strip()
    email = str(payload.get("email", "")).strip().lower()
    password = str(payload.get("password", ""))

    missing_fields = []
    if not full_name:
        missing_fields.append("fullName")
    if not email:
        missing_fields.append("email")
    if not password:
        missing_fields.append("password")

    if missing_fields:
        return JsonResponse(
            {"message": "Required fields are missing.", "missingFields": missing_fields},
            status=400,
        )

    if not EMAIL_REGEX.match(email):
        return JsonResponse({"message": "Invalid email format."}, status=400)

    if not STRONG_PASSWORD_REGEX.match(password):
        return JsonResponse(
            {
                "message": "Password must be at least 8 characters and include uppercase, lowercase, number, and special character."
            },
            status=400,
        )

    try:
        collection = users_collection()
        now = datetime.now(timezone.utc)
        collection.insert_one(
            {
                "fullName": full_name,
                "email": email,
                "passwordHash": make_password(password),
                "createdAt": now,
                "updatedAt": now,
            }
        )

        return JsonResponse(
            {"message": "Account created successfully. Your account is ready."},
            status=201,
        )
    except DuplicateKeyError:
        return JsonResponse({"message": "An account with this email already exists."}, status=409)
    except PyMongoError as error:
        return mongo_error_response(error, "signup")


@csrf_exempt
def signin(request):
    if request.method != "POST":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    payload = parse_json(request)
    if payload is None:
        return JsonResponse({"message": "Invalid JSON body."}, status=400)

    email = str(payload.get("email", "")).strip().lower()
    password = str(payload.get("password", ""))

    if not email or not password:
        return JsonResponse({"message": "Email and password are required."}, status=400)

    if not EMAIL_REGEX.match(email):
        return JsonResponse({"message": "Invalid email format."}, status=400)

    try:
        collection = users_collection()
        user = collection.find_one({"email": email})
        if not user or not check_password(password, user.get("passwordHash", "")):
            return JsonResponse({"message": "Invalid email or password."}, status=401)

        return JsonResponse(
            {
                "message": "Sign in successful.",
                "user": {
                    "fullName": user.get("fullName", ""),
                    "email": user.get("email", ""),
                    "phone": user.get("phone", ""),
                    "address": user.get("address", ""),
                },
            },
            status=200,
        )
    except PyMongoError as error:
        return mongo_error_response(error, "signin")


@csrf_exempt
def profile_get(request):
    if request.method != "GET":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    email = str(request.GET.get("email", "")).strip().lower()
    if not email or not EMAIL_REGEX.match(email):
        return JsonResponse({"message": "Valid email is required."}, status=400)

    try:
        user = users_collection().find_one({"email": email})
        if not user:
            return JsonResponse({"message": "User not found."}, status=404)

        return JsonResponse(
            {
                "user": {
                    "fullName": user.get("fullName", ""),
                    "email": user.get("email", ""),
                    "phone": user.get("phone", ""),
                    "address": user.get("address", ""),
                }
            },
            status=200,
        )
    except PyMongoError as error:
        return mongo_error_response(error, "signin")


@csrf_exempt
def profile_update(request):
    if request.method != "POST":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    payload = parse_json(request)
    if payload is None:
        return JsonResponse({"message": "Invalid JSON body."}, status=400)

    email = str(payload.get("email", "")).strip().lower()
    full_name = str(payload.get("fullName", "")).strip()
    phone = str(payload.get("phone", "")).strip()
    address = str(payload.get("address", "")).strip()

    if not email or not EMAIL_REGEX.match(email):
        return JsonResponse({"message": "Valid email is required."}, status=400)
    if not full_name:
        return JsonResponse({"message": "Full name is required."}, status=400)
    if not phone:
        return JsonResponse({"message": "Phone number is required."}, status=400)
    if not PHONE_REGEX.match(phone):
        return JsonResponse({"message": "Phone number must contain only digits and be 8 to 15 characters."}, status=400)
    if not address:
        return JsonResponse({"message": "Address is required."}, status=400)

    try:
        updated = users_collection().update_one(
            {"email": email},
            {
                "$set": {
                    "fullName": full_name,
                    "phone": phone,
                    "address": address,
                    "updatedAt": datetime.now(timezone.utc),
                }
            },
        )

        if updated.matched_count == 0:
            return JsonResponse({"message": "User not found."}, status=404)

        return JsonResponse(
            {
                "message": "Profile updated successfully.",
                "user": {
                    "fullName": full_name,
                    "email": email,
                    "phone": phone,
                    "address": address,
                },
            },
            status=200,
        )
    except PyMongoError as error:
        return mongo_error_response(error, "signin")


@csrf_exempt
def password_reset_request(request):
    if request.method != "POST":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    payload = parse_json(request)
    if payload is None:
        return JsonResponse({"message": "Invalid JSON body."}, status=400)

    email = str(payload.get("email", "")).strip().lower()
    generic_message = "If the email exists, password reset instructions were sent."

    if not email or not EMAIL_REGEX.match(email):
        return JsonResponse({"message": generic_message}, status=200)

    try:
        user = users_collection().find_one({"email": email})
        if not user:
            return JsonResponse({"message": generic_message}, status=200)

        otp_code = f"{secrets.randbelow(1000000):06d}"
        now = datetime.now(timezone.utc)
        expires_at = now + timedelta(minutes=settings.RESET_OTP_TTL_MINUTES)

        reset_tokens_collection().replace_one(
            {"email": email},
            {
                "email": email,
                "otpHash": make_password(otp_code),
                "expiresAt": expires_at,
                "used": False,
                "createdAt": now,
                "updatedAt": now,
            },
            upsert=True,
        )

        # Try sending email but keep generic user-facing response to prevent enumeration.
        try:
            send_password_reset_email(email, otp_code)
        except Exception:
            pass

        return JsonResponse({"message": generic_message}, status=200)
    except PyMongoError as error:
        return mongo_error_response(error, "reset")


@csrf_exempt
def password_reset_verify_otp(request):
    if request.method != "POST":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    payload = parse_json(request)
    if payload is None:
        return JsonResponse({"message": "Invalid JSON body."}, status=400)

    email = str(payload.get("email", "")).strip().lower()
    otp = str(payload.get("otp", "")).strip()
    if not email or not otp:
        return JsonResponse({"message": "Email and OTP are required."}, status=400)

    try:
        token_doc = reset_tokens_collection().find_one({"email": email})
        if (
            not token_doc
            or token_doc.get("used")
            or is_expired(token_doc.get("expiresAt"))
            or not check_password(otp, token_doc.get("otpHash", ""))
        ):
            return JsonResponse({"message": "Invalid or expired OTP."}, status=400)

        return JsonResponse({"message": "OTP verified successfully. You can reset your password now."}, status=200)
    except PyMongoError as error:
        return mongo_error_response(error, "reset")


@csrf_exempt
def password_reset_confirm(request):
    if request.method != "POST":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    payload = parse_json(request)
    if payload is None:
        return JsonResponse({"message": "Invalid JSON body."}, status=400)

    email = str(payload.get("email", "")).strip().lower()
    otp = str(payload.get("otp", "")).strip()
    new_password = str(payload.get("newPassword", ""))

    if not email or not otp or not new_password:
        return JsonResponse({"message": "Email, OTP, and new password are required."}, status=400)

    if not STRONG_PASSWORD_REGEX.match(new_password):
        return JsonResponse(
            {
                "message": "Password must be at least 8 characters and include uppercase, lowercase, number, and special character."
            },
            status=400,
        )

    try:
        token_collection = reset_tokens_collection()
        token_doc = token_collection.find_one({"email": email})
        now = datetime.now(timezone.utc)
        if (
            not token_doc
            or token_doc.get("used")
            or is_expired(token_doc.get("expiresAt"))
            or not check_password(otp, token_doc.get("otpHash", ""))
        ):
            return JsonResponse({"message": "Invalid or expired OTP."}, status=400)

        updated = users_collection().update_one(
            {"email": email},
            {"$set": {"passwordHash": make_password(new_password), "updatedAt": now}},
        )
        if updated.matched_count == 0:
            return JsonResponse({"message": "Unable to reset password right now."}, status=400)

        token_collection.update_one(
            {"email": email},
            {"$set": {"used": True, "updatedAt": now}},
        )

        return JsonResponse({"message": "Password reset successful. You can now sign in."}, status=200)
    except PyMongoError as error:
        return mongo_error_response(error, "reset")


@csrf_exempt
def catalog_categories(request):
    if request.method != "GET":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    try:
        seed_catalog_if_empty()
        pipeline = [
            {"$group": {"_id": "$category", "count": {"$sum": 1}}},
            {"$sort": {"_id": 1}},
        ]
        grouped = list(products_collection().aggregate(pipeline))

        categories = [
            {
                "key": row.get("_id"),
                "label": to_category_label(row.get("_id", "")),
                "count": int(row.get("count", 0)),
            }
            for row in grouped
            if row.get("_id")
        ]
        total = sum(row["count"] for row in categories)

        return JsonResponse(
            {
                "categories": [{"key": "all", "label": "All Products", "count": total}] + categories
            },
            status=200,
        )
    except PyMongoError as error:
        return mongo_error_response(error, "signin")


@csrf_exempt
def catalog_products(request):
    if request.method != "GET":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    category = str(request.GET.get("category", "all")).strip().lower()
    query_text = str(request.GET.get("q", "")).strip()
    limit_raw = str(request.GET.get("limit", "")).strip()
    limit = 0
    if limit_raw.isdigit():
        limit = max(0, min(int(limit_raw), 50))

    mongo_filter = {}
    if category and category != "all":
        mongo_filter["category"] = category

    if query_text:
        escaped = re.escape(query_text)
        mongo_filter["$or"] = [
            {"name": {"$regex": escaped, "$options": "i"}},
            {"brand": {"$regex": escaped, "$options": "i"}},
            {"category": {"$regex": escaped, "$options": "i"}},
        ]

    try:
        seed_catalog_if_empty()
        cursor = products_collection().find(
            mongo_filter,
            {
                "_id": 0,
                "name": 1,
                "brand": 1,
                "category": 1,
                "price": 1,
                "image": 1,
                "rating": 1,
                "reviews": 1,
                "discount": 1,
            },
        ).sort("reviews", -1)
        if limit:
            cursor = cursor.limit(limit)
        docs = list(cursor)

        # Default limit: cap at 200 to avoid sending too many products
        if not limit:
            limit = 200
        docs = docs[:limit]
        return JsonResponse({"products": docs, "count": len(docs)}, status=200)
    except PyMongoError as error:
        return mongo_error_response(error, "signin")


@csrf_exempt
def catalog_product_detail(request):
    if request.method != "GET":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    name = str(request.GET.get("name", "")).strip()
    category = str(request.GET.get("category", "")).strip().lower()
    if not name:
        return JsonResponse({"message": "Product name is required."}, status=400)

    mongo_filter = {"name": name}
    if category:
        mongo_filter["category"] = category

    try:
        seed_catalog_if_empty()
        product = products_collection().find_one(
            mongo_filter,
            {
                "_id": 0,
                "name": 1,
                "brand": 1,
                "category": 1,
                "price": 1,
                "image": 1,
                "rating": 1,
                "reviews": 1,
                "discount": 1,
                "stockQuantity": 1,
                "description": 1,
            },
        )
        if not product:
            return JsonResponse({"message": "Product not found."}, status=404)

        return JsonResponse({"product": build_product_detail_payload(product)}, status=200)
    except PyMongoError as error:
        return mongo_error_response(error, "signin")


@csrf_exempt
def cart_get(request):
    if request.method != "GET":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    email = str(request.GET.get("email", "")).strip().lower()
    if not email or not EMAIL_REGEX.match(email):
        return JsonResponse({"message": "Valid email is required."}, status=400)

    try:
        return JsonResponse(build_cart_response(email), status=200)
    except PyMongoError as error:
        return mongo_error_response(error, "signin")


@csrf_exempt
def cart_add(request):
    if request.method != "POST":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    payload = parse_json(request)
    if payload is None:
        return JsonResponse({"message": "Invalid JSON body."}, status=400)

    email = str(payload.get("email", "")).strip().lower()
    name = str(payload.get("name", "")).strip()
    category = str(payload.get("category", "")).strip().lower()
    brand = str(payload.get("brand", "")).strip()
    image = str(payload.get("image", "")).strip()
    quantity = max(1, int(payload.get("quantity", 1) or 1))
    try:
        provided_price = float(payload.get("price", 0) or 0)
    except (TypeError, ValueError):
        provided_price = 0.0

    if not email or not EMAIL_REGEX.match(email):
        return JsonResponse({"message": "Valid email is required."}, status=400)
    if not name:
        return JsonResponse({"message": "Product name is required."}, status=400)

    try:
        seed_catalog_if_empty()
        product = products_collection().find_one(
            {"name": name, **({"category": category} if category else {})},
            {"_id": 0, "name": 1, "brand": 1, "category": 1, "price": 1, "image": 1, "discount": 1},
        )
        if product:
            final_price = float(product.get("price", 0))
            if product.get("discount"):
                final_price = round(final_price * (1 - (int(product.get("discount", 0)) / 100)), 2)
            product_name = product.get("name", name)
            product_brand = product.get("brand", brand)
            product_category = product.get("category", category)
            product_image = product.get("image", image)
        else:
            if provided_price <= 0:
                return JsonResponse({"message": "Product not found."}, status=404)
            final_price = round(provided_price, 2)
            product_name = name
            product_brand = brand
            product_category = category
            product_image = image

        cart_items_collection().update_one(
            {"email": email, "name": product_name},
            {
                "$set": {
                    "email": email,
                    "name": product_name,
                    "brand": product_brand,
                    "category": product_category,
                    "image": product_image,
                    "price": final_price,
                    "updatedAt": datetime.now(timezone.utc),
                },
                "$inc": {"quantity": quantity},
                "$setOnInsert": {"createdAt": datetime.now(timezone.utc)},
            },
            upsert=True,
        )

        response = build_cart_response(email)
        response["message"] = f"{product_name} added to cart."
        return JsonResponse(response, status=200)
    except PyMongoError as error:
        return mongo_error_response(error, "signin")


@csrf_exempt
def cart_update(request):
    if request.method != "POST":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    payload = parse_json(request)
    if payload is None:
        return JsonResponse({"message": "Invalid JSON body."}, status=400)

    email = str(payload.get("email", "")).strip().lower()
    name = str(payload.get("name", "")).strip()
    quantity = int(payload.get("quantity", 1) or 1)

    if not email or not EMAIL_REGEX.match(email):
        return JsonResponse({"message": "Valid email is required."}, status=400)
    if not name:
        return JsonResponse({"message": "Product name is required."}, status=400)

    try:
        collection = cart_items_collection()
        if quantity <= 0:
            collection.delete_one({"email": email, "name": name})
        else:
            collection.update_one(
                {"email": email, "name": name},
                {"$set": {"quantity": quantity, "updatedAt": datetime.now(timezone.utc)}},
            )

        response = build_cart_response(email)
        response["message"] = "Cart updated successfully."
        return JsonResponse(response, status=200)
    except PyMongoError as error:
        return mongo_error_response(error, "signin")


@csrf_exempt
def cart_remove(request):
    if request.method != "POST":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    payload = parse_json(request)
    if payload is None:
        return JsonResponse({"message": "Invalid JSON body."}, status=400)

    email = str(payload.get("email", "")).strip().lower()
    name = str(payload.get("name", "")).strip()

    if not email or not EMAIL_REGEX.match(email):
        return JsonResponse({"message": "Valid email is required."}, status=400)
    if not name:
        return JsonResponse({"message": "Product name is required."}, status=400)

    try:
        cart_items_collection().delete_one({"email": email, "name": name})
        response = build_cart_response(email)
        response["message"] = "Item removed from cart."
        return JsonResponse(response, status=200)
    except PyMongoError as error:
        return mongo_error_response(error, "signin")


@csrf_exempt
def checkout_summary(request):
    if request.method != "POST":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    payload = parse_json(request)
    if payload is None:
        return JsonResponse({"message": "Invalid JSON body."}, status=400)

    email = str(payload.get("email", "")).strip().lower()
    items = payload.get("items", [])

    try:
        source_items = get_checkout_source_items(email, items)
        summary = build_checkout_summary(source_items)
        return JsonResponse(summary, status=200)
    except ValueError as error:
        return JsonResponse({"message": str(error)}, status=400)
    except PyMongoError as error:
        return mongo_error_response(error, "checkout")


@csrf_exempt
def checkout_place_order(request):
    if request.method != "POST":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    payload = parse_json(request)
    if payload is None:
        return JsonResponse({"message": "Invalid JSON body."}, status=400)

    validation = validate_checkout_payload(payload)
    field_errors = validation.get("fieldErrors", {})
    if field_errors:
        return JsonResponse(
            {
                "message": "Please correct the highlighted checkout fields.",
                "fieldErrors": field_errors,
            },
            status=400,
        )

    email = validation["email"]
    items = payload.get("items", [])

    try:
        source_items = get_checkout_source_items(email, items)
        summary = build_checkout_summary(source_items)
        if validation["paymentMethod"] == "card":
            payment_ok, payment_message = simulate_payment_gateway(validation["cardNumber"])
            if not payment_ok:
                return JsonResponse({"message": payment_message}, status=402)

        now = datetime.now(timezone.utc)
        order_number = generate_order_number()
        order_document = {
            "id": order_number,
            "orderNumber": order_number,
            "status": "Processing",
            "fullName": validation["fullName"],
            "email": email,
            "phone": validation["phone"],
            "shippingAddress": {
                "addressLine1": validation["addressLine1"],
                "city": validation["city"],
                "postalCode": validation["postalCode"],
                "country": validation["country"],
            },
            "payment": {
                "method": validation["paymentMethod"],
                "cardholderName": validation["cardholderName"],
                "cardBrand": detect_card_brand(validation["cardNumber"]) if validation["paymentMethod"] == "card" else "",
                "maskedCardNumber": mask_card_number(validation["cardNumber"]) if validation["paymentMethod"] == "card" else "",
            },
            "items": summary["items"],
            "subtotal": summary["subtotal"],
            "shipping": summary["shipping"],
            "tax": summary["tax"],
            "total": summary["total"],
            "createdAt": now,
            "updatedAt": now,
        }

        orders_collection().insert_one(order_document)
        cart_items_collection().delete_many({"email": email})

        response = build_order_response(order_document)
        response["message"] = "Order placed successfully."
        return JsonResponse(response, status=201)
    except ValueError as error:
        return JsonResponse({"message": str(error)}, status=400)
    except DuplicateKeyError:
        return JsonResponse({"message": "A similar order is already being processed. Please try again."}, status=409)
    except PyMongoError as error:
        return mongo_error_response(error, "checkout")


@csrf_exempt
def order_list(request):
    if request.method != "GET":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    email = str(request.GET.get("email", "")).strip().lower()
    if not email or not EMAIL_REGEX.match(email):
        return JsonResponse({"message": "Valid email is required."}, status=400)

    try:
        order_docs = list(orders_collection().find({"email": email}).sort("createdAt", -1))
        orders = [build_order_response(order_doc)["order"] for order_doc in order_docs]
        return JsonResponse({"orders": orders, "count": len(orders)}, status=200)
    except PyMongoError as error:
        return mongo_error_response(error, "order")


@csrf_exempt
def order_cancel(request):
    if request.method != "POST":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    payload = parse_json(request)
    if payload is None:
        return JsonResponse({"message": "Invalid JSON body."}, status=400)

    email = str(payload.get("email", "")).strip().lower()
    order_number = str(payload.get("orderNumber", "")).strip().upper()

    if not email or not EMAIL_REGEX.match(email):
        return JsonResponse({"message": "Valid email is required."}, status=400)
    if not order_number:
        return JsonResponse({"message": "Order number is required."}, status=400)

    try:
        order_doc = orders_collection().find_one({"orderNumber": order_number, "email": email})
        if not order_doc:
            return JsonResponse({"message": "Order not found."}, status=404)

        timeline = build_order_timeline(order_doc)
        if order_doc.get("status") == "Cancelled":
            return JsonResponse({"message": "This order is already cancelled."}, status=409)
        if not timeline.get("canCancel"):
            return JsonResponse(
                {
                    "message": f"Orders can only be cancelled within {CANCEL_WINDOW_HOURS} hours of confirmation."
                },
                status=409,
            )

        cancelled_at = datetime.now(timezone.utc)
        orders_collection().update_one(
            {"orderNumber": order_number, "email": email},
            {
                "$set": {
                    "status": "Cancelled",
                    "cancelledAt": cancelled_at,
                    "updatedAt": cancelled_at,
                }
            },
        )

        updated_order = orders_collection().find_one({"orderNumber": order_number, "email": email})
        response = build_order_response(updated_order)
        response["message"] = "Order cancelled successfully."
        return JsonResponse(response, status=200)
    except PyMongoError as error:
        return mongo_error_response(error, "order")


@csrf_exempt
def order_detail(request):
    if request.method != "GET":
        return JsonResponse({"message": "Method not allowed."}, status=405)

    order_number = str(request.GET.get("orderNumber", "")).strip()
    if not order_number:
        return JsonResponse({"message": "Order number is required."}, status=400)

    try:
        order_doc = orders_collection().find_one({"orderNumber": order_number})
        if not order_doc:
            return JsonResponse({"message": "Order not found."}, status=404)

        return JsonResponse(build_order_response(order_doc), status=200)
    except PyMongoError as error:
        return mongo_error_response(error, "order")
