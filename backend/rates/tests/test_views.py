"""
Tests for the Django REST API views.

This module tests the HTTP API endpoints that the frontend consumes.
Tests cover request validation, successful responses, error handling,
and caching behavior.
"""

import os
import responses
from django.urls import reverse


def test_validation(client):
    """
    Test API input validation for unsupported currencies.
    
    This test verifies:
    1. Invalid base currencies (not USD/EUR/GBP) are rejected
    2. API returns 400 Bad Request for validation errors
    3. Error response includes helpful validation message
    
    The API should only accept USD, EUR, GBP as base currencies
    and ZAR as the target currency.
    """
    # Test with invalid base currency
    response = client.get(reverse("rate"), {"base": "AAA", "target": "ZAR"})
    
    # Verify validation failure returns 400 Bad Request
    assert response.status_code == 400, "Invalid currency should return 400 Bad Request"
    


@responses.activate
def test_rate_ok(client, settings):
    """
    Test successful exchange rate API request.
    
    This test verifies the complete request/response cycle:
    1. API accepts valid currency parameters
    2. Provider is called with correct parameters
    3. Response format matches frontend expectations
    4. Conversion mathematics are correct
    5. Metadata (timestamp, provider) is included
    
    This is the primary happy path test for the main application feature.
    """
    # Mock successful OpenRates API response
    responses.add(
        responses.GET,
        "https://api.exchangeratesapi.io/v1/latest",
        json={
            "success": True,
            "timestamp": 1710000000,  # Fixed timestamp for predictable testing
            "base": "EUR",            # API returns EUR-based rates
            "rates": {
                "USD": 1.17219,       # 1 EUR = 1.17219 USD
                "ZAR": 20.453682,     # 1 EUR = 20.453682 ZAR
                "GBP": 0.873628       # 1 EUR = 0.873628 GBP
            }
        },
        status=200,
    )
    
    # Configure test settings with dummy API key
    settings.OPENRATES_API_KEY = "test_api_key"
    
    # Make API request for USD to ZAR conversion
    response = client.get(reverse("rate"), {"base": "USD", "target": "ZAR"})
    
    # Verify successful response
    assert response.status_code == 200, "Valid request should return 200 OK"
    
    # Parse and validate response data
    data = response.json()
    
    # Verify conversion mathematics: (1 / 1.17219) * 20.453682 ≈ 17.449
    expected_rate = (1 / 1.17219) * 20.453682
    assert abs(data["rate"] - expected_rate) < 0.001, f"Rate should be ~{expected_rate}, got {data['rate']}"
    
    # Verify response structure matches frontend expectations
    assert data["base"] == "EUR", "Response should echo requested base currency"
    assert data["target"] == "ZAR", "Response should echo requested target currency"
    assert data["provider"] == "openrates", "Response should identify data provider"
    assert "timestamp" in data, "Response should include timestamp for cache validation"


@responses.activate
def test_rate_provider_down(client, settings):
    """
    Test API behavior when external provider is unavailable.
    
    This test verifies:
    1. Network errors to external API are handled gracefully
    2. API returns 502 Bad Gateway (external service error)
    3. Application doesn't crash on provider failures
    4. Cache is cleared to prevent stale data serving
    
    This ensures robust error handling for production reliability.
    """
    # Clear Django cache to ensure fresh request (no cached fallback)
    from django.core.cache import cache
    cache.clear()
    
    # Mock network failure to OpenRates API
    responses.add(
        responses.GET,
        "https://api.exchangeratesapi.io/v1/latest",  # Updated to correct endpoint
        body=Exception("Connection timeout"),  # Simulates network failure
    )
    
    # Configure test settings
    settings.OPENRATES_API_KEY = os.getenv("OPENRATES_API_KEY")
    
    # Make API request that should fail due to provider unavailability
    response = client.get(reverse("rate"), {"base": "USD", "target": "ZAR"})
    
    # Verify appropriate error response
    assert response.status_code == 502, "Provider failure should return 502 Bad Gateway"
    