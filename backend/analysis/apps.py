"""App configuration for the BriefReady analysis app."""
from django.apps import AppConfig


class AnalysisConfig(AppConfig):
    """Django AppConfig for the stateless analysis API."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "analysis"
