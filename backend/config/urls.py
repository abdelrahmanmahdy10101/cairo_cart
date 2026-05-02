from django.urls import include, path

from auth_api import views

urlpatterns = [
    path("", views.api_index, name="api_index"),
    path("favicon.ico", views.favicon, name="favicon"),
    path("api/health", views.health, name="health"),
    path("api/catalog/categories", views.catalog_categories, name="catalog_categories"),
    path("api/catalog/products", views.catalog_products, name="catalog_products"),
    path("api/catalog/product-detail", views.catalog_product_detail, name="catalog_product_detail"),
    path("api/cart", views.cart_get, name="cart_get"),
    path("api/cart/add", views.cart_add, name="cart_add"),
    path("api/cart/update", views.cart_update, name="cart_update"),
    path("api/cart/remove", views.cart_remove, name="cart_remove"),
    path("api/checkout/summary", views.checkout_summary, name="checkout_summary"),
    path("api/checkout/place-order", views.checkout_place_order, name="checkout_place_order"),
    path("api/orders/list", views.order_list, name="order_list"),
    path("api/orders/cancel", views.order_cancel, name="order_cancel"),
    path("api/orders/detail", views.order_detail, name="order_detail"),
    path("api/auth/", include("auth_api.urls")),
]
