"""
Tests for the OpenRates API provider client.

This module tests the currency conversion functionality that interfaces with
the external exchangeratesapi.io service. Due to the free tier limitations
(EUR-only base currency), the provider implements currency conversion mathematics.
"""

import responses
from rates.provider import OpenRatesClient


@responses.activate
def test_convert_ok():
    """
    Test successful currency conversion from USD to ZAR.
    
    This test verifies:
    1. The provider correctly calls the /latest endpoint (free tier requirement)
    2. Currency conversion mathematics work correctly using EUR as pivot
    3. Response structure matches expected format
    4. Timestamp is preserved from the API response
    
    Conversion logic tested: USD → EUR → ZAR
    Formula: (1 / USD_to_EUR_rate) * ZAR_to_EUR_rate
    """
    # Mock the OpenRates /latest endpoint with realistic EUR-based rates
    responses.add(
        responses.GET,
        "https://api.exchangeratesapi.io/v1/latest",
        json={
            "success": True,
            "timestamp": 1710000000,  # Fixed timestamp for consistent testing
            "base": "EUR",  # Free tier only supports EUR as base
            "target": "ZAR",  
            "rates": {
                "USD": 1.17219,     # 1 EUR = 1.17219 USD
                "ZAR": 20.453682,   # 1 EUR = 20.453682 ZAR  
                "GBP": 0.873628     # 1 EUR = 0.873628 GBP (for future tests)
            }
        },
        status=200,
    )
    
    # Create client instance with dummy API key
    client = OpenRatesClient(api_key="test_api_key")
    
    # Test conversion: 1 USD should convert to approximately 17.449 ZAR
    result = client.convert("USD", "ZAR", 1)
    
    # Verify conversion mathematics: (1 / 1.17219) * 20.453682 ≈ 17.449
    expected_rate = (1 / 1.17219) * 20.453682
    assert abs(result["rate"] - expected_rate) < 0.001, f"Expected ~{expected_rate}, got {result['rate']}"
    
    # Verify response structure and metadata
    assert result["timestamp"] == 1710000000, "Timestamp should be preserved from API"
    assert result["base"] == "EUR", "Base currency should match request"
    assert result["target"] == "ZAR", "Target currency should match request"


@responses.activate  
def test_convert_error():
    """
    Test error handling when OpenRates API returns an error.
    
    This test verifies:
    1. API errors (quota exceeded, invalid key, etc.) are properly handled
    2. RuntimeError is raised with meaningful error message
    3. Client doesn't crash on API error responses
    
    Common API errors include:
    - Code 104: Monthly quota reached
    - Code 101: Invalid API key
    - Code 102: Inactive account
    """
    # Mock API error response (quota exceeded scenario)
    responses.add(
        responses.GET,
        "https://api.exchangeratesapi.io/v1/latest",
        json={
            "success": False,
            "error": {
                "code": 104,
                "message": "Your monthly quota has been reached. Please upgrade your subscription plan."
            }
        },
        status=200,  # API returns 200 even for application errors
    )
    
    client = OpenRatesClient(api_key="test_api_key")
    
    # Verify that API errors raise RuntimeError with descriptive message
    try:
        client.convert("USD", "ZAR", 1)
        assert False, "Expected RuntimeError to be raised for API error"
    except RuntimeError as error:
        # Verify error message contains quota information for debugging
        assert "quota" in str(error).lower(), f"Error message should mention quota: {error}"