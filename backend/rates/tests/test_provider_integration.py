"""
Integration tests for the OpenRates API provider.

These tests make real API calls to exchangeratesapi.io and require:
1. A valid OPENRATES_API_KEY environment variable
2. Internet connectivity
3. API quota availability

NOTE: Free tier only supports EUR as base currency, so all conversions
must go through EUR (EUR->USD, EUR->ZAR, etc.). Cross-currency conversions
like USD->ZAR are calculated via EUR in the provider logic.

Run these tests separately from unit tests:
    pytest backend/rates/tests/test_provider_integration.py

Skip integration tests during regular development:
    pytest backend/rates/tests/test_provider.py  # unit tests only
"""

import os
import pytest
import requests
from rates.provider import OpenRatesClient


@pytest.mark.integration
class TestOpenRatesIntegration:
    """Integration tests that hit the real exchangeratesapi.io API."""
    
    @classmethod
    def setup_class(cls):
        """Check if integration tests can run."""
        cls.api_key = os.getenv("OPENRATES_API_KEY")
        cls.base_url = os.getenv("OPENRATES_BASE_URL", "https://api.exchangeratesapi.io/v1")
        
        if not cls.api_key:
            pytest.skip("OPENRATES_API_KEY not set - skipping integration tests")
    
    def test_debug_api_response(self):
        """Debug test to see what the actual API returns."""
        # Make a direct API call to see the raw response
        url = f"{self.base_url}/latest"
        params = {"access_key": self.api_key}
        
        print(f"\n=== DEBUG: Making request to {url} ===")
        print(f"Parameters: {params}")
        
        response = requests.get(url, params=params, timeout=(2, 3))
        
        print(f"Status Code: {response.status_code}")
        print(f"Headers: {dict(response.headers)}")
        
        try:
            data = response.json()
            print(f"JSON Response: {data}")
            
            # Check what's in the response
            print(f"Success: {data.get('success')}")
            print(f"Base: {data.get('base')}")
            print(f"Timestamp: {data.get('timestamp')}")
            print(f"Rates keys: {list(data.get('rates', {}).keys()) if data.get('rates') else 'No rates'}")
            
            if 'error' in data:
                print(f"Error: {data['error']}")
                
        except Exception as e:
            print(f"Failed to parse JSON: {e}")
            print(f"Raw response text: {response.text}")
        
        # This test should always pass - it's just for debugging
        assert True
    
    @pytest.mark.slow
    def test_real_api_eur_to_zar_conversion(self):
        """Test real API call for EUR to ZAR conversion (direct conversion)."""
        client = OpenRatesClient(base_url=self.base_url, api_key=self.api_key)
        
        try:
            result = client.convert("EUR", "ZAR", 1.0)
            
            # Verify response structure
            assert "rate" in result
            assert "timestamp" in result
            assert "base" in result
            assert "target" in result
            
            # Verify response values
            assert result["base"] == "EUR"
            assert result["target"] == "ZAR"
            assert isinstance(result["rate"], float)
            assert result["rate"] > 0
            
            # Sanity check: EUR to ZAR rate should be reasonable (15-25 range historically)
            assert 15 < result["rate"] < 25, f"EUR/ZAR rate seems unrealistic: {result['rate']}"
            
        except RuntimeError as e:
            if "quota" in str(e).lower() or "subscription" in str(e).lower():
                pytest.skip(f"API quota/subscription issue: {e}")
            elif "rates data" in str(e) or "not supported" in str(e):
                pytest.skip(f"API issue or ZAR not supported in free tier: {e}")
            else:
                raise
    
    @pytest.mark.slow
    @pytest.mark.quota
    def test_real_api_cross_currency_usd_to_zar(self):
        """Test cross-currency conversion USD to ZAR (calculated via EUR)."""
        client = OpenRatesClient(base_url=self.base_url, api_key=self.api_key)
        
        try:
            result = client.convert("USD", "ZAR", 1.0)
            
            # Verify response structure
            assert "rate" in result
            assert "timestamp" in result
            assert "base" in result
            assert "target" in result
            
            # Verify response values
            assert result["base"] == "EUR"  # API base is always EUR
            assert result["target"] == "ZAR"
            assert isinstance(result["rate"], float)
            assert result["rate"] > 0
            
            # Sanity check: USD to ZAR rate should be reasonable (12-22 range historically)
            assert 12 < result["rate"] < 22, f"USD/ZAR rate seems unrealistic: {result['rate']}"
            
        except RuntimeError as e:
            if "quota" in str(e).lower() or "subscription" in str(e).lower():
                pytest.skip(f"API quota/subscription issue: {e}")
            elif "rates data" in str(e) or "not supported" in str(e):
                pytest.skip(f"API issue or currency not supported in free tier: {e}")
            else:
                raise
    
    def test_real_api_multi_amount_conversion(self):
        """Test real API call with different amounts."""
        client = OpenRatesClient(base_url=self.base_url, api_key=self.api_key)
        
        try:
            # Test 100 EUR to ZAR (direct conversion that works)
            result = client.convert("EUR", "ZAR", 100.0)
            
            assert result["rate"] > 1500, "100 EUR should convert to more than 1500 ZAR"
            assert result["rate"] < 2500, "100 EUR should convert to less than 2500 ZAR"
            
        except RuntimeError as e:
            if "quota" in str(e).lower() or "subscription" in str(e).lower():
                pytest.skip(f"API quota/subscription issue: {e}")
            elif "rates data" in str(e):
                pytest.skip(f"API returned empty rates: {e}")
            else:
                raise
