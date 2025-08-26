/**
 * Comprehensive end-to-end tests for the VOSS Exchange Rate application.
 * 
 * This suite covers complete user workflows, error scenarios, and
 * accessibility requirements in a real browser environment.
 */

describe('VOSS Exchange Rate - Comprehensive E2E Tests', () => {
  
  beforeEach(() => {
    // Clear localStorage before each test to ensure clean state
    cy.clearLocalStorage();
  });

  describe('Application Loading and Initial State', () => {
    it('should load the application successfully', () => {
      cy.visit('/');
      
      // Verify page loads without errors
      cy.title().should('contain', 'VOSS'); // Adjust based on actual title
      
      // Verify essential elements are present
      cy.get('[data-testid="currency-selector"]').should('be.visible');
      cy.get('[data-testid="zar-rate-display"]').should('be.visible');
      cy.get('[data-testid="voss-logo"]').should('be.visible');
    });

    it('should display default currency selection', () => {
      cy.visit('/');
      
      // Verify USD is selected by default (or whatever the default is)
      cy.get('select#base').should('have.value', 'USD');
    });

    it('should load initial exchange rate', () => {
      // Mock the initial API call
      cy.intercept('GET', '/api/rate?base=USD&target=ZAR', {
        rate: 18.5,
        base: 'USD',
        target: 'ZAR',
        provider: 'openrates',
        timestamp: Date.now()
      }).as('initialRate');
      
      cy.visit('/');
      
      // Verify initial API call is made
      cy.wait('@initialRate');
      
      // Verify rate is displayed
      cy.get('input#zar').should('have.value', '18.5');
    });
  });

  describe('Currency Selection and Rate Updates', () => {
    beforeEach(() => {
      // Set up common API intercepts
      cy.intercept('GET', '/api/rate?base=USD&target=ZAR', {
        rate: 18.1234,
        base: 'USD',
        target: 'ZAR',
        provider: 'openrates',
        timestamp: Date.now()
      }).as('usdRate');
      
      cy.intercept('GET', '/api/rate?base=EUR&target=ZAR', {
        rate: 19.5678,
        base: 'EUR', 
        target: 'ZAR',
        provider: 'openrates',
        timestamp: Date.now()
      }).as('eurRate');
      
      cy.intercept('GET', '/api/rate?base=GBP&target=ZAR', {
        rate: 22.9876,
        base: 'GBP',
        target: 'ZAR', 
        provider: 'openrates',
        timestamp: Date.now()
      }).as('gbpRate');
    });

    it('should update rate when changing from USD to EUR', () => {
      cy.visit('/');
      cy.wait('@usdRate');
      
      // Verify initial USD rate
      cy.get('input#zar').should('have.value', '18.1234');
      
      // Change to EUR
      cy.get('select#base').select('EUR');
      cy.wait('@eurRate');
      
      // Verify EUR rate is displayed
      cy.get('input#zar').should('have.value', '19.5678');
    });

    it('should update rate when changing to GBP', () => {
      cy.visit('/');
      
      // Change to GBP
      cy.get('select#base').select('GBP');
      cy.wait('@gbpRate');
      
      // Verify GBP rate is displayed
      cy.get('input#zar').should('have.value', '22.9876');
    });

    it('should show loading state during rate fetch', () => {
      // Delay the EUR response to test loading state
      cy.intercept('GET', '/api/rate?base=EUR&target=ZAR', {
        delay: 1000,
        body: {
          rate: 19.5678,
          base: 'EUR',
          target: 'ZAR'
        }
      }).as('slowEurRate');
      
      cy.visit('/');
      
      // Change currency and immediately check loading state
      cy.get('select#base').select('EUR');
      cy.get('[data-testid="loading-indicator"]').should('be.visible');
      
      // Wait for response and verify loading disappears
      cy.wait('@slowEurRate');
      cy.get('[data-testid="loading-indicator"]').should('not.exist');
    });
  });

  describe('Error Handling', () => {
    it('should clear previous errors on successful requests', () => {
      // First request fails
      cy.intercept('GET', '/api/rate?base=EUR&target=ZAR', {
        statusCode: 500
      }).as('errorRequest');
      
      cy.visit('/');
      cy.get('select#base').select('EUR');
      cy.wait('@errorRequest');
      
      // Verify error is shown
      cy.get('[data-testid="error-message"]').should('be.visible');
      
      // Second request succeeds
      cy.intercept('GET', '/api/rate?base=USD&target=ZAR', {
        rate: 18.5,
        base: 'USD',
        target: 'ZAR'
      }).as('successRequest');
      
      cy.get('select#base').select('USD');
      cy.wait('@successRequest');
      
      // Verify error is cleared
      cy.get('[data-testid="error-message"]').should('not.exist');
    });
  });

  describe('User Experience and Performance', () => {
    it('should be responsive to rapid currency changes', () => {
      // Mock all currencies
      ['USD', 'EUR', 'GBP'].forEach(currency => {
        cy.intercept('GET', `/api/rate?base=${currency}&target=ZAR`, {
          rate: Math.random() * 20 + 15,
          base: currency,
          target: 'ZAR'
        });
      });
      
      cy.visit('/');
      
      // Rapidly change currencies
      cy.get('select#base').select('EUR');
      cy.get('select#base').select('GBP');
      cy.get('select#base').select('USD');
      
      // Application should remain functional
      cy.get('input#zar').should('exist');
      cy.get('select#base').should('not.be.disabled');
    });

    it('should disable selector during loading', () => {
      cy.intercept('GET', '/api/rate?base=EUR&target=ZAR', {
        delay: 500,
        body: { rate: 19.5, base: 'EUR', target: 'ZAR' }
      }).as('delayedResponse');
      
      cy.visit('/');
      
      // Change currency
      cy.get('select#base').select('EUR');
      
      // Selector should be disabled during loading
      cy.get('select#base').should('be.disabled');
      
      // Wait for response
      cy.wait('@delayedResponse');
      
      // Selector should be re-enabled
      cy.get('select#base').should('not.be.disabled');
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      cy.visit('/');
      
      // Verify form elements have labels
      cy.get('select#base').should(($el) => {
        const hasAria = $el.attr('aria-label') || $el.attr('aria-labelledby');
        expect(!!hasAria).to.be.true;
      });
      
      cy.get('input#zar').should(($el) => {
        const hasAria = $el.attr('aria-label') || $el.attr('aria-labelledby');
        expect(!!hasAria).to.be.true;
      });
    });

    it('should announce loading and error states to screen readers', () => {
      cy.intercept('GET', '/api/rate?base=EUR&target=ZAR', {
        delay: 500,
        body: { rate: 19.5, base: 'EUR', target: 'ZAR' }
      });
      
      cy.visit('/');
      
      cy.get('select#base').select('EUR');
      
      // Loading indicator should be announced
      cy.get('[data-testid="loading-indicator"]').should(($el) => {
        const ariaLive = $el.attr('aria-live');
        expect(['polite', 'assertive']).to.include(ariaLive);
      });
    });
  });

  describe('Visual and Layout Testing', () => {
    it('should display the VOSS branding correctly', () => {
      cy.visit('/');
      
      // Verify logo is displayed
      cy.get('[data-testid="voss-logo"]')
        .should('be.visible')
        .and('have.attr', 'alt', 'VOSS');
    });

    it('should have responsive design on mobile viewports', () => {
      cy.viewport('iphone-6');
      cy.visit('/');
      
      // Verify mobile layout
      cy.get('.container').should('be.visible');
      cy.get('select#base').should('be.visible');
      cy.get('input#zar').should('be.visible');
    });

    it('should maintain layout on desktop viewports', () => {
      cy.viewport(1920, 1080);
      cy.visit('/');
      
      // Verify desktop layout
      cy.get('.container').should('be.visible');
      cy.get('select#base').should('be.visible');
      cy.get('input#zar').should('be.visible');
    });
  });
});