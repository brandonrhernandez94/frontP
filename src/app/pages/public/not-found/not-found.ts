import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="not-found">
      <div class="container not-found__inner">
        <span class="not-found__code">404</span>
        <span class="eyebrow">Página no encontrada</span>
        <h1>Esta página se quedó sin tinta</h1>
        <p>
          La dirección que buscas no existe o cambió de lugar. Vuelve al inicio o explora la
          tienda para seguir imprimiendo.
        </p>
        <div class="inline" style="justify-content: center">
          <a class="btn btn--primary btn--lg" routerLink="/">Volver al inicio</a>
          <a class="btn btn--outline btn--lg" routerLink="/tienda">Ir a la tienda</a>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .not-found {
        display: grid;
        place-items: center;
        min-height: calc(100vh - var(--header-h) - 120px);
        padding-block: 4rem;
        background:
          radial-gradient(circle at 20% 20%, rgba(0, 191, 209, 0.12), transparent 34%),
          radial-gradient(circle at 80% 80%, rgba(230, 0, 126, 0.1), transparent 34%);
        text-align: center;
      }

      .not-found__inner {
        max-width: 640px;
      }

      .not-found__code {
        display: block;
        font-family: var(--font-display);
        font-size: clamp(5rem, 18vw, 9rem);
        font-weight: 700;
        line-height: 1;
        letter-spacing: -0.06em;
        color: transparent;
        -webkit-text-stroke: 2px var(--cyan);
      }

      .not-found h1 {
        margin-bottom: 0.7rem;
      }

      .not-found p {
        margin-bottom: 1.6rem;
        color: var(--muted);
      }
    `,
  ],
})
export class NotFound {}
