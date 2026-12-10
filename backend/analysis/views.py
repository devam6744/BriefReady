"""API views for BriefReady."""
from django.conf import settings
from rest_framework.decorators import api_view
from rest_framework.request import Request
from rest_framework.response import Response


@api_view(["GET"])
def health_view(request: Request) -> Response:
    """Return service health and whether AI is configured without exposing secrets."""
    ai_configured = bool(settings.GEMINI_API_KEY)
    model = (settings.GEMINI_MODEL or None) if ai_configured else None
    return Response(
        {
            "status": "ok",
            "ai_configured": ai_configured,
            "model": model,
            "version": "1.0",
        }
    )
