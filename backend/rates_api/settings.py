# backend/rates_api/settings.py
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

# Load .env file from project root (one level up from backend/)
load_dotenv(BASE_DIR.parent / '.env')

SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key")
DEBUG = os.getenv("DEBUG", "false").lower() == "true"
ALLOWED_HOSTS = os.getenv("ALLOWED_HOSTS", "*").split(",")

INSTALLED_APPS = [
    "django.contrib.contenttypes",
    "django.contrib.staticfiles",
    "rest_framework",
    "corsheaders",
    "rates",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
]

ROOT_URLCONF = "rates_api.urls"
WSGI_APPLICATION = "rates_api.wsgi.application"
ASGI_APPLICATION = "rates_api.asgi.application"

TEMPLATES = []

DATABASES = { "default": { "ENGINE": "django.db.backends.sqlite3", "NAME": BASE_DIR / "db.sqlite3" } }

STATIC_URL = "static/"

REST_FRAMEWORK = {
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
}

# Caching: locmem by default
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "rates-cache",
    }
}

# CORS Configuration
cors_origins = os.getenv("CORS_ALLOWED_ORIGINS", "")
if cors_origins:
    CORS_ALLOWED_ORIGINS = [origin.strip() for origin in cors_origins.split(",") if origin.strip()]
else:
    # Default for development
    CORS_ALLOWED_ORIGINS = ["http://localhost:4200", "http://localhost:8080"]

# For development, allow all origins if DEBUG is True
if DEBUG:
    CORS_ALLOW_ALL_ORIGINS = True

# Provider env
OPENRATES_BASE_URL = os.getenv("OPENRATES_BASE_URL", "https://api.exchangeratesapi.io/v1")
OPENRATES_API_KEY = os.getenv("OPENRATES_API_KEY", "")
RATES_CACHE_SECONDS = int(os.getenv("RATES_CACHE_SECONDS", "600"))

SUPPORTED = {"USD", "EUR", "GBP", "ZAR"}