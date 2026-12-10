"""URL routing for the analysis API."""
from django.urls import path

from .views import AnalyzeView, health_view

urlpatterns = [
    path("health/", health_view, name="health"),
    path("analyze/", AnalyzeView.as_view(), name="analyze"),
]
