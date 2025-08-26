import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div style="max-width:480px;margin:2rem auto;font-family:system-ui;">
      <h1>Welcome to Voss Exchange Rates</h1>
      <p>This application helps you check ZAR exchange rates for different base currencies.</p>
      <p><a routerLink="/rates">Go to Rates →</a></p>
    </div>
  `
})
export class HomeComponent {
}
