from django.urls import path
from rates.views import get_rate, healthz

urlpatterns = [
    path("api/rate", get_rate, name="rate"),
    path("api/healthz", healthz, name="healthz"),
]