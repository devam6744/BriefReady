"""Custom error formatting and DRF exception handler."""
import math
from typing import Any

from rest_framework import status
from rest_framework.exceptions import ParseError, Throttled, ValidationError
from rest_framework.response import Response
from rest_framework.views import exception_handler


def error_response(
    code: str,
    message: str,
    http_status: int,
    retry_after: int | None = None,
) -> Response:
    """Return a JSON error matching SPEC section 7."""
    payload: dict[str, Any] = {
        "error": {
            "code": code,
            "message": message,
        }
    }
    if retry_after is not None:
        payload["error"]["retry_after"] = retry_after
    return Response(payload, status=http_status)


def custom_exception_handler(exc: Exception, context: dict[str, Any]) -> Response:
    """Normalize DRF and unhandled exceptions into SPEC section 7 error shape."""
    if isinstance(exc, Throttled):
        wait_seconds = int(math.ceil(exc.wait)) if exc.wait is not None else 60
        return error_response(
            code="rate_limited",
            message="Too many requests. Please wait a few minutes and try again.",
            http_status=status.HTTP_429_TOO_MANY_REQUESTS,
            retry_after=wait_seconds,
        )

    if isinstance(exc, (ParseError, ValidationError)):
        return error_response(
            code="invalid_input",
            message="Please send the request as text.",
            http_status=status.HTTP_400_BAD_REQUEST,
        )

    response = exception_handler(exc, context)
    if response is not None:
        return error_response(
            code="invalid_input" if response.status_code < 500 else "server_error",
            message="Please send the request as text."
            if response.status_code < 500
            else "Something went wrong. Please try again.",
            http_status=response.status_code,
        )

    return error_response(
        code="server_error",
        message="Something went wrong. Please try again.",
        http_status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )
