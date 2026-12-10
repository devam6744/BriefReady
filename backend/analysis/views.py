"""API views for BriefReady."""
import logging
import uuid

from django.conf import settings
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .errors import error_response
from .pipeline import normalise_text, run
from .throttles import AnalyzeThrottle

logger = logging.getLogger("analysis")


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


class AnalyzeView(APIView):
    """Validate incoming client request text and return deterministic/AI analysis."""

    throttle_classes = [AnalyzeThrottle]

    def post(self, request: Request) -> Response:
        """Analyse a pasted project request and return structured brief artifacts."""
        request_id = uuid.uuid4().hex[:12]

        if not isinstance(request.data, dict) or not isinstance(
            request.data.get("text"), str
        ):
            return error_response(
                code="invalid_input",
                message="Please send the request as text.",
                http_status=status.HTTP_400_BAD_REQUEST,
            )

        normalised = normalise_text(request.data["text"])
        if len(normalised) < 15:
            return error_response(
                code="invalid_input",
                message="Please paste a longer request (at least 15 characters).",
                http_status=status.HTTP_400_BAD_REQUEST,
            )

        max_chars = settings.MAX_INPUT_CHARS
        if len(normalised) > max_chars:
            return error_response(
                code="invalid_input",
                message=f"That request is too long (maximum {max_chars} characters).",
                http_status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            result = run(normalised)
        except Exception as exc:
            logger.error(
                "request_id=%s error_type=%s",
                request_id,
                type(exc).__name__,
            )
            return error_response(
                code="server_error",
                message="Something went wrong. Please try again.",
                http_status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        confirmed_count = sum(1 for it in result["items"] if it["status"] == "confirmed")
        unclear_count = sum(1 for it in result["items"] if it["status"] == "unclear")
        missing_count = sum(1 for it in result["items"] if it["status"] == "missing")
        logger.info(
            "request_id=%s mode=%s confirmed=%d unclear=%d missing=%d elapsed_ms=%d rejected_quotes=%d",
            request_id,
            result["mode"],
            confirmed_count,
            unclear_count,
            missing_count,
            result["meta"]["elapsed_ms"],
            result["meta"]["rejected_quotes"],
        )
        return Response(result, status=status.HTTP_200_OK)
