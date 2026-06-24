from django.conf import settings


def api_config(request):
    return {
        'FASTAPI_BASE_URL': settings.FASTAPI_BASE_URL,
    }
