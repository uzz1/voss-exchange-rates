/**
 * Unit tests for the rate service.
 * 
 * These tests verify the service's HTTP communication, error handling,
 * and data transformation logic without depending on the actual API.
 */

import axios, { AxiosError } from 'axios';
import { fetchRate, BaseCurrency } from './rate.service';

// Mock axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('RateService', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  describe('fetchRate - Success Cases', () => {
    it('should fetch USD to ZAR rate successfully', async () => {
      const mockResponse = {
        status: 200,
        data: {
          rate: 18.5,
          base: 'USD',
          target: 'ZAR',
          provider: 'openrates',
          timestamp: 1710000000
        }
      };
      
      mockedAxios.get.mockResolvedValue(mockResponse);
      
      const result = await fetchRate('USD');
      
      expect(mockedAxios.get).toHaveBeenCalledWith('/api/rate', {
        params: { base: 'USD', target: 'ZAR' },
        timeout: 10000
      });
      expect(result).toBe(18.5);
    });

    it('should fetch EUR to ZAR rate successfully', async () => {
      const mockResponse = {
        status: 200,
        data: {
          rate: 19.8,
          base: 'EUR',
          target: 'ZAR',
          provider: 'openrates',
          timestamp: 1710000000
        }
      };
      
      mockedAxios.get.mockResolvedValue(mockResponse);
      
      const result = await fetchRate('EUR');
      
      expect(mockedAxios.get).toHaveBeenCalledWith('/api/rate', {
        params: { base: 'EUR', target: 'ZAR' },
        timeout: 10000
      });
      expect(result).toBe(19.8);
    });

    it('should fetch GBP to ZAR rate successfully', async () => {
      const mockResponse = {
        status: 200,
        data: {
          rate: 22.1,
          base: 'GBP', 
          target: 'ZAR',
          provider: 'openrates',
          timestamp: 1710000000
        }
      };
      
      mockedAxios.get.mockResolvedValue(mockResponse);
      
      const result = await fetchRate('GBP');
      
      expect(result).toBe(22.1);
    });
  });

  describe('fetchRate - Error Handling', () => {
    it('should handle HTTP 400 error (bad request)', async () => {
      const axiosError = new AxiosError(
        'Bad Request',
        '400',
        undefined,
        undefined,
        {
          status: 400,
          statusText: 'Bad Request',
          data: { error: 'Invalid currency code' },
          headers: {},
          config: {} as any
        }
      );
      
      mockedAxios.get.mockRejectedValue(axiosError);
      
      await expect(fetchRate('USD')).rejects.toThrow('Request failed with status 400');
    });

    it('should handle HTTP 502 error (bad gateway)', async () => {
      const axiosError = new AxiosError(
        'Bad Gateway',
        '502',
        undefined,
        undefined,
        {
          status: 502,
          statusText: 'Bad Gateway',
          data: { error: 'External service unavailable' },
          headers: {},
          config: {} as any
        }
      );
      
      mockedAxios.get.mockRejectedValue(axiosError);
      
      await expect(fetchRate('USD')).rejects.toThrow('Server error: External service unavailable');
    });

    it('should handle network timeout', async () => {
      const timeoutError = new AxiosError(
        'timeout of 10000ms exceeded',
        'ECONNABORTED',
        undefined,
        undefined,
        undefined
      );
      
      mockedAxios.get.mockRejectedValue(timeoutError);
      
      await expect(fetchRate('USD')).rejects.toThrow('Request timeout - please try again');
    });

    it('should handle network connection error', async () => {
      const networkError = new AxiosError(
        'Network Error',
        'ERR_NETWORK',
        undefined,
        undefined,
        undefined
      );
      
      mockedAxios.get.mockRejectedValue(networkError);
      
      await expect(fetchRate('USD')).rejects.toThrow('Network error - check your connection');
    });

    it('should handle unknown axios error', async () => {
      const unknownError = new AxiosError(
        'Unknown error',
        'UNKNOWN',
        undefined,
        undefined,
        undefined
      );
      
      mockedAxios.get.mockRejectedValue(unknownError);
      
      await expect(fetchRate('USD')).rejects.toThrow('Request failed: Unknown error');
    });

    it('should handle non-axios errors', async () => {
      const genericError = new Error('Generic error');
      
      mockedAxios.get.mockRejectedValue(genericError);
      
      await expect(fetchRate('USD')).rejects.toThrow('Unable to fetch exchange rate');
    });
  });

  describe('fetchRate - Response Validation', () => {
    it('should handle missing rate in response', async () => {
      const mockResponse = {
        status: 200,
        data: {
          base: 'USD',
          target: 'ZAR',
          provider: 'openrates'
          // Missing rate field
        }
      };
      
      mockedAxios.get.mockResolvedValue(mockResponse);
      
      await expect(fetchRate('USD')).rejects.toThrow('Invalid response format');
    });

    it('should handle non-numeric rate', async () => {
      const mockResponse = {
        status: 200,
        data: {
          rate: 'invalid',
          base: 'USD',
          target: 'ZAR',
          provider: 'openrates'
        }
      };
      
      mockedAxios.get.mockResolvedValue(mockResponse);
      
      await expect(fetchRate('USD')).rejects.toThrow('Invalid rate value');
    });

    it('should handle null response data', async () => {
      const mockResponse = {
        status: 200,
        data: null
      };
      
      mockedAxios.get.mockResolvedValue(mockResponse);
      
      await expect(fetchRate('USD')).rejects.toThrow('Invalid response format');
    });

    it('should handle empty response data', async () => {
      const mockResponse = {
        status: 200,
        data: {}
      };
      
      mockedAxios.get.mockResolvedValue(mockResponse);
      
      await expect(fetchRate('USD')).rejects.toThrow('Invalid response format');
    });
  });

  describe('fetchRate - Input Validation', () => {
    it('should validate currency parameter types', async () => {
      // Test with invalid currency types
      const invalidCurrencies = [null, undefined, 123, {}, []];
      
      for (const invalidCurrency of invalidCurrencies) {
        await expect(fetchRate(invalidCurrency as any)).rejects.toThrow();
      }
    });
  });

  describe('fetchRate - Request Configuration', () => {
    it('should set correct timeout', async () => {
      const mockResponse = {
        status: 200,
        data: { rate: 18.5, base: 'USD', target: 'ZAR' }
      };
      
      mockedAxios.get.mockResolvedValue(mockResponse);
      
      await fetchRate('USD');
      
      expect(mockedAxios.get).toHaveBeenCalledWith(
        '/api/rate',
        expect.objectContaining({
          timeout: 10000
        })
      );
    });

    it('should use correct API endpoint', async () => {
      const mockResponse = {
        status: 200,
        data: { rate: 18.5, base: 'USD', target: 'ZAR' }
      };
      
      mockedAxios.get.mockResolvedValue(mockResponse);
      
      await fetchRate('USD');
      
      expect(mockedAxios.get).toHaveBeenCalledWith(
        '/api/rate',
        expect.anything()
      );
    });

    it('should always use ZAR as target currency', async () => {
      const mockResponse = {
        status: 200,
        data: { rate: 18.5, base: 'USD', target: 'ZAR' }
      };
      
      mockedAxios.get.mockResolvedValue(mockResponse);
      
      await fetchRate('EUR');
      
      expect(mockedAxios.get).toHaveBeenCalledWith(
        '/api/rate',
        expect.objectContaining({
          params: expect.objectContaining({
            target: 'ZAR'
          })
        })
      );
    });
  });
});