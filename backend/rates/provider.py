from __future__ import annotations
import os, time, requests
from typing import Dict, Any

DEFAULT_TIMEOUT = (2, 3)  # connect, read

class OpenRatesClient:
    def __init__(self, base_url: str | None = None, api_key: str | None = None):
        self.base_url = (base_url or os.getenv("OPENRATES_BASE_URL") or "").rstrip("/")
        self.api_key = api_key or os.getenv("OPENRATES_API_KEY") or ""
        if not self.api_key:
            raise RuntimeError("OPENRATES_API_KEY not set")

    def convert(self, from_cur: str, to_cur: str, amount: float = 1.0) -> Dict[str, Any]:
        # Free tier only supports EUR base, so we get latest rates and calculate
        url = f"{self.base_url}/latest"
        params = {"access_key": self.api_key}
        r = requests.get(url, params=params, timeout=DEFAULT_TIMEOUT)
        
        try:
            data = r.json()
        except Exception as e:
            raise RuntimeError(f"Provider returned non-JSON: {e}") from e

        if not data.get("success", True):
            error_info = data.get("error", {})
            code = error_info.get("code", "unknown")
            msg = error_info.get("message", "OpenRates error")
            raise RuntimeError(f"OpenRates error (code={code}): {msg}")

        rates = data.get("rates", {})
        base = data.get("base", "EUR")
        timestamp = data.get("timestamp", int(time.time()))
        
        if not rates:
            raise RuntimeError("OpenRates response missing rates data")
        
        # Calculate conversion rate
        # All rates are relative to EUR, so we need to convert between currencies
        if from_cur == base:  # EUR
            if to_cur not in rates:
                raise RuntimeError(f"Target currency {to_cur} not supported")
            rate = rates[to_cur]
        elif to_cur == base:  # to EUR
            if from_cur not in rates:
                raise RuntimeError(f"Source currency {from_cur} not supported")
            rate = 1.0 / rates[from_cur]
        else:
            # Convert from one non-EUR currency to another via EUR
            if from_cur not in rates or to_cur not in rates:
                missing = []
                if from_cur not in rates:
                    missing.append(from_cur)
                if to_cur not in rates:
                    missing.append(to_cur)
                raise RuntimeError(f"Currency(ies) not supported: {', '.join(missing)}")
            
            # Convert from_cur to EUR, then EUR to to_cur
            eur_rate = 1.0 / rates[from_cur]  # from_cur to EUR
            rate = eur_rate * rates[to_cur]   # EUR to to_cur
        
        return {
            "rate": float(rate * amount), 
            "timestamp": int(timestamp),
            "base": base,
            "target": to_cur
        }