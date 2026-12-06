import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './components/header/header';
import { Footer } from './components/footer/footer';
import { InkBackground } from './components/ink-background/ink-background';
import { AuthService } from './services/auth.service';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer, InkBackground],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly auth = inject(AuthService);

  readonly whatsappUrl = `https://wa.me/${environment.whatsapp}?text=${encodeURIComponent(
    'Hola InkPro, necesito asesoría.',
  )}`;

  constructor() {
    // Restaura el rol/estado real del usuario al abrir la aplicación.
    this.auth.refreshProfile().subscribe();
  }
}
