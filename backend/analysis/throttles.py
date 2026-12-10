"""Rate throttling for POST /api/analyze/."""
from django.conf import settings
from rest_framework.throttling import SimpleRateThrottle


class AnalyzeThrottle(SimpleRateThrottle):
    """IP-based rate limiter for the analyze endpoint."""

    scope = "analyze"

    def get_rate(self):
        """Read rate from explicit override or current Django settings."""
        explicit = getattr(self, "rate", None)
        if explicit:
            return explicit
        rates = getattr(settings, "REST_FRAMEWORK", {}).get("DEFAULT_THROTTLE_RATES", {})
        return rates.get(self.scope, settings.RATE_LIMIT)

    def get_cache_key(self, request, view):
        """Scope throttle bucket to client IP (respecting NUM_PROXIES=1)."""
        return self.cache_format % {
            "scope": self.scope,
            "ident": self.get_ident(request),
        }
