"""Root URL configuration for BriefReady."""
from django.urls import include, path

urlpatterns = [
    path("api/", include("analysis.urls")),
]
