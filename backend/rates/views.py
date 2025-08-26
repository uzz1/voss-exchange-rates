from __future__ import annotations
from django.conf import settings
from django.views.decorators.http import require_GET
from django.core.cache import cache
from django.http import JsonResponse
from rates.provider import OpenRatesClient

@require_GET
def healthz(request):
    return JsonResponse({"ok": True})

def _validate(cur: str) -> bool:
    return cur in settings.SUPPORTED

@require_GET
def get_rate(request):
    base = (request.GET.get("base") or "").upper()
    target = (request.GET.get("target") or "").upper()
    if not _validate(base) or not _validate(target):
        return JsonResponse({"error": "Unsupported currency"}, status=400)
    if base == target:
        return JsonResponse({"base": base, "target": target, "rate": 1.0, "provider": "openrates", "timestamp": None})

    cache_key = f"rate:{base}:{target}"
    cached = cache.get(cache_key)
    if cached:
        return JsonResponse({"base": base, "target": target, **cached, "provider": "openrates"})

    try:
        client = OpenRatesClient()
        data = client.convert(base, target, 1.0)
        cache.set(cache_key, data, timeout=settings.RATES_CACHE_SECONDS)
        return JsonResponse({"base": base, "target": target, **data, "provider": "openrates"})
    except Exception:
        return JsonResponse({"error": "Upstream provider unavailable", "provider": "openrates"}, status=502)