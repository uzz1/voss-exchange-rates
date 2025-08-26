import axios, { AxiosError } from "axios";
export type BaseCurrency = "USD" | "EUR" | "GBP";

interface RateResponse {
  base: string;
  target: string;
  rate: number;
  provider: string;
  timestamp: number | null;
}

interface ErrorResponse {
  error: string;
  provider?: string;
}

export async function fetchRate(base: BaseCurrency): Promise<number> {
  const url = `/api/rate?base=${base}&target=ZAR`;
  
  try {
    const resp = await axios.get<RateResponse>(url, { timeout: 5000 });
    
    // Check if the response has the expected structure
    if (resp.data && typeof resp.data.rate === 'number') {
      return resp.data.rate;
    } else {
      throw new Error('Invalid response format: missing or invalid rate');
    }
  } catch (error) {
    console.error('Detailed error:', error);
    
    // Handle axios errors (4xx, 5xx status codes)
    if (error instanceof AxiosError) {
      const errorData = error.response?.data as ErrorResponse | undefined;
      
      console.log('Axios error details:', {
        status: error.response?.status,
        code: error.code,
        message: error.message,
        config: {
          url: error.config?.url,
          baseURL: error.config?.baseURL,
          method: error.config?.method
        }
      });
      
      if (error.response?.status === 400) {
        throw new Error('Invalid currency selection');
      } else if (error.response?.status === 502) {
        throw new Error('Exchange rate service temporarily unavailable');
      } else if (errorData?.error) {
        throw new Error(errorData.error);
      } else if (error.code === 'ERR_NETWORK') {
        throw new Error('Network connection failed - unable to reach server');
      } else if (error.code === 'ECONNREFUSED') {
        throw new Error('Connection refused - server may be down');
      }
    }
    
    // Handle network errors, timeouts, etc.
    if (error instanceof Error) {
      if (error.message.includes('timeout')) {
        throw new Error('Request timed out');
      } else if (error.message.includes('Network Error')) {
        throw new Error('Network connection failed');
      }
    }
    
    // Generic fallback with more info
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`Unable to fetch exchange rate: ${errorMessage}`);
  }
}