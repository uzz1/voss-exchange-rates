import { Component, OnInit } from '@angular/core';
import { fetchRate } from './rate.service';
import { NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';

export type BaseCurrency = 'USD' | 'EUR' | 'GBP';
const BASES = ['USD', 'EUR', 'GBP'] as const;
function isBaseCurrency(x: string): x is BaseCurrency {
  return (BASES as readonly string[]).includes(x);
}

@Component({
  selector: 'app-rates',
  standalone: true,                        
  imports: [NgIf, NgFor, FormsModule],  
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  readonly availableCurrencies: BaseCurrency[] = [...BASES];
  base: BaseCurrency = (localStorage.getItem('base') as BaseCurrency) || 'USD';
  zar = '';
  loading = false;
  error: string | null = null;
  vossLogo = '/assets/voss-logo.avif';
  initializing = true;
  async ngOnInit() {
    try {
      await this.onChange(this.base);
    } finally {
      this.initializing = false;
    }
  }

  async onChange(newBaseRaw: string) {
    if (!isBaseCurrency(newBaseRaw)) {
      this.error = 'Unsupported currency selected';
      return;
    }
    const newBase: BaseCurrency = newBaseRaw;
    this.base = newBase;
    localStorage.setItem('base', newBase);
    this.loading = true;
    this.error = null;
    try {
      const rate = await fetchRate(newBase);
      this.zar = String(rate);
      this.error = null; // Clear any previous errors on success
    } catch (error: any) {
      console.error('Rate fetch error:', error);
      this.error = 'Unable to fetch exchange rate';
      this.zar = '';
    } finally {
      this.loading = false;
    }
  }
}