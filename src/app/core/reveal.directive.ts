import { Directive, ElementRef, Input, OnDestroy, OnInit, inject } from '@angular/core';

/**
 * Añade una animación suave al entrar en el viewport.
 * Uso: <section appReveal>...</section> o <div [appReveal]="120">...</div>
 * El valor numérico es el retardo en milisegundos.
 */
@Directive({
  selector: '[appReveal]',
  standalone: true,
  host: { class: 'reveal' },
})
export class RevealDirective implements OnInit, OnDestroy {
  private readonly element = inject(ElementRef<HTMLElement>);
  private observer?: IntersectionObserver;

  @Input() appReveal: number | string = 0;

  ngOnInit(): void {
    const node = this.element.nativeElement as HTMLElement;
    node.style.transitionDelay = `${Number(this.appReveal) || 0}ms`;

    if (typeof IntersectionObserver === 'undefined') {
      node.classList.add('reveal--visible');
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            node.classList.add('reveal--visible');
            this.observer?.unobserve(node);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );

    this.observer.observe(node);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
