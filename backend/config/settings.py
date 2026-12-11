"""Django settings for BriefReady (stateless API, no ORM models)."""
import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _parse_csv(value: str) -> list[str]:
    return [item.strip() for item in value.split(",") if item.strip()]


DEBUG = os.getenv("DJANGO_DEBUG", "false").lower() == "true"

SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "").strip()
if not SECRET_KEY:
    if DEBUG or os.getenv("PYTEST_CURRENT_TEST"):
        SECRET_KEY = "dev-only-briefready-local-secret-key"
    else:
        raise RuntimeError("DJANGO_SECRET_KEY must be set when DJANGO_DEBUG is false.")

_default_hosts = ["localhost", "127.0.0.1", ".onrender.com", ".vercel.app"]
_env_hosts = _parse_csv(os.getenv("ALLOWED_HOSTS", ""))
ALLOWED_HOSTS = list(dict.fromkeys([*_env_hosts, *_default_hosts]))

_env_cors = _parse_csv(os.getenv("CORS_ALLOWED_ORIGINS", ""))
CORS_ALLOWED_ORIGINS = _env_cors if _env_cors else (["http://localhost:5173"] if DEBUG else [])

INSTALLED_APPS = [
    "corsheaders",
    "rest_framework",
    "analysis",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
TEMPLATES: list[dict] = []
WSGI_APPLICATION = "config.wsgi.application"

# Kept unused as permitted by SPEC section 5; no models or migrations exist.
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}

CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "briefready-default",
    }
}

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = False
USE_TZ = True

# Proxy & security settings
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
USE_X_FORWARDED_HOST = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"

# BriefReady application configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
GEMINI_FALLBACK_MODEL = os.getenv("GEMINI_FALLBACK_MODEL", "gemini-3.1-flash-lite").strip()
GEMINI_TIMEOUT_SECONDS = int(os.getenv("GEMINI_TIMEOUT_SECONDS", "30"))
AI_DAILY_CAP = int(os.getenv("AI_DAILY_CAP", "300"))
MAX_INPUT_CHARS = int(os.getenv("MAX_INPUT_CHARS", "5000"))
RATE_LIMIT = os.getenv("RATE_LIMIT", "30/hour").strip()

REST_FRAMEWORK = {
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_AUTHENTICATION_CLASSES": [],
    "DEFAULT_PERMISSION_CLASSES": [],
    "UNAUTHENTICATED_USER": None,
    "NUM_PROXIES": 1,
    "DEFAULT_THROTTLE_RATES": {
        "analyze": RATE_LIMIT,
    },
    "EXCEPTION_HANDLER": "analysis.errors.custom_exception_handler",
}

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "briefready": {
            "format": "%(asctime)s %(levelname)s %(name)s %(message)s",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "briefready",
        },
    },
    "loggers": {
        "analysis": {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        },
    },
}
