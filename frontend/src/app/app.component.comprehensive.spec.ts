/**
 * Comprehensive unit tests for AppComponent.
 * 
 * This suite extends the basic component tests with:
 * - User interaction testing
 * - Service integration testing  
 * - Error state handling
 * - Loading state validation
 * - LocalStorage persistence
 */

import { TestBed, ComponentFixture, fakeAsync, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';
import { AppComponent } from './app.component';
import { fetchRate } from './rate.service';

// Mock the rate service
jest.mock('./rate.service');
const mockFetchRate = fetchRate as jest.MockedFunction<typeof fetchRate>;

describe('AppComponent - Comprehensive Tests', () => {
  let component: AppComponent;
  let fixture: ComponentFixture<AppComponent>;
  let compiled: HTMLElement;

  beforeEach(async () => {
    // Clear localStorage before each test
    localStorage.clear();
    
    await TestBed.configureTestingModule({
      imports: [AppComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
    compiled = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    // Clean up mocks
    jest.clearAllMocks();
  });

  describe('Component Initialization', () => {
    it('should initialize with default values', () => {
      expect(component.base).toBeDefined();
      expect(component.zar).toBe(0);
      expect(component.loading).toBe(false);
      expect(component.error).toBe('');
    });

    it('should load saved currency from localStorage', () => {
      // Set a saved currency in localStorage
      localStorage.setItem('base', 'EUR');
      
      // Create new component instance
      fixture = TestBed.createComponent(AppComponent);
      component = fixture.componentInstance;
      
      expect(component.base).toBe('EUR');
    });

    it('should use default currency when localStorage is empty', () => {
      // Ensure localStorage is clear
      localStorage.removeItem('base');
      
      fixture = TestBed.createComponent(AppComponent);
      component = fixture.componentInstance;
      
      expect(component.base).toBe('USD'); // Assuming USD is default
    });
  });

  describe('Template Rendering', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should render currency selector', () => {
      const selector = compiled.querySelector('select#base');
      expect(selector).toBeTruthy();
      expect(selector?.getAttribute('id')).toBe('base');
    });

    it('should render ZAR rate input', () => {
      const zarInput = compiled.querySelector('input#zar');
      expect(zarInput).toBeTruthy();
      expect(zarInput?.getAttribute('readonly')).not.toBeNull();
    });

    it('should populate currency options', () => {
      const options = compiled.querySelectorAll('select#base option');
      expect(options.length).toBeGreaterThan(0);
      
      // Check for expected currencies
      const optionValues = Array.from(options).map(opt => (opt as HTMLOptionElement).value);
      expect(optionValues).toContain('USD');
      expect(optionValues).toContain('EUR');
      expect(optionValues).toContain('GBP');
    });

    it('should display loading state', async () => {
      component.loading = true;
      fixture.detectChanges();
      
      const loadingElement = compiled.querySelector('[data-testid="loading"]');
      expect(loadingElement).toBeTruthy();
    });

    it('should display error message', () => {
      component.error = 'Test error message';
      fixture.detectChanges();
      
      const errorElement = compiled.querySelector('[data-testid="error"]');
      expect(errorElement?.textContent).toContain('Test error message');
    });
  });

  describe('User Interactions', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should update base currency on selection change', fakeAsync(() => {
      mockFetchRate.mockResolvedValue(18.5);
      
      const selector = compiled.querySelector('select#base') as HTMLSelectElement;
      
      // Change selection to EUR
      selector.value = 'EUR';
      selector.dispatchEvent(new Event('change'));
      
      tick();
      
      expect(component.base).toBe('EUR');
      expect(localStorage.getItem('base')).toBe('EUR');
    }));

    it('should call rate service on currency change', fakeAsync(() => {
      mockFetchRate.mockResolvedValue(19.2);
      
      const selector = compiled.querySelector('select#base') as HTMLSelectElement;
      selector.value = 'EUR';
      selector.dispatchEvent(new Event('change'));
      
      tick();
      
      expect(mockFetchRate).toHaveBeenCalledWith('EUR');
      expect(component.zar).toBe(19.2);
    }));

    it('should handle rate service errors', fakeAsync(() => {
      mockFetchRate.mockRejectedValue(new Error('API Error'));
      
      const selector = compiled.querySelector('select#base') as HTMLSelectElement;
      selector.value = 'EUR';
      selector.dispatchEvent(new Event('change'));
      
      tick();
      
      expect(component.error).toContain('API Error');
      expect(component.loading).toBe(false);
    }));
  });

  describe('Loading States', () => {
    it('should show loading during rate fetch', fakeAsync(() => {
      // Mock delayed response
      mockFetchRate.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve(18.5), 100))
      );
      
      component.onChange({ target: { value: 'EUR' } } as any);
      
      expect(component.loading).toBe(true);
      
      tick(100);
      
      expect(component.loading).toBe(false);
      expect(component.zar).toBe(18.5);
    }));

    it('should disable selector during loading', fakeAsync(() => {
      mockFetchRate.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve(18.5), 100))
      );
      
      fixture.detectChanges();
      component.onChange({ target: { value: 'EUR' } } as any);
      fixture.detectChanges();
      
      const selector = compiled.querySelector('select#base') as HTMLSelectElement;
      expect(selector.disabled).toBe(true);
      
      tick(100);
      fixture.detectChanges();
      
      expect(selector.disabled).toBe(false);
    }));
  });

  describe('Error Handling', () => {
    it('should clear previous errors on new request', fakeAsync(() => {
      // Set initial error state
      component.error = 'Previous error';
      fixture.detectChanges();
      
      mockFetchRate.mockResolvedValue(18.5);
      
      component.onChange({ target: { value: 'EUR' } } as any);
      
      expect(component.error).toBe('');
      
      tick();
    }));

    it('should handle network errors gracefully', fakeAsync(() => {
      mockFetchRate.mockRejectedValue(new Error('Network error'));
      
      component.onChange({ target: { value: 'EUR' } } as any);
      
      tick();
      
      expect(component.error).toBeTruthy();
      expect(component.zar).toBe(0); // Should not update rate on error
    }));

    it('should handle invalid rate responses', fakeAsync(() => {
      mockFetchRate.mockResolvedValue(NaN);
      
      component.onChange({ target: { value: 'EUR' } } as any);
      
      tick();
      
      expect(component.error).toBeTruthy();
      expect(component.zar).toBe(0);
    }));
  });

  describe('Accessibility', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should have proper labels for form controls', () => {
      const baseLabel = compiled.querySelector('label[for="base"]');
      const zarLabel = compiled.querySelector('label[for="zar"]');
      
      expect(baseLabel).toBeTruthy();
      expect(zarLabel).toBeTruthy();
    });

    it('should have appropriate ARIA attributes', () => {
      const selector = compiled.querySelector('select#base');
      const zarInput = compiled.querySelector('input#zar');
      
      // Check for accessibility attributes
      expect(selector?.getAttribute('aria-label') || selector?.getAttribute('aria-labelledby')).toBeTruthy();
      expect(zarInput?.getAttribute('aria-label') || zarInput?.getAttribute('aria-labelledby')).toBeTruthy();
    });

    it('should announce loading state to screen readers', () => {
      component.loading = true;
      fixture.detectChanges();
      
      const loadingElement = compiled.querySelector('[data-testid="loading"]');
      expect(loadingElement?.getAttribute('aria-live')).toBeTruthy();
    });
  });
});