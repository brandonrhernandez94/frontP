import { AfterViewInit, Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs/operators';
import Swal from 'sweetalert2';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header implements AfterViewInit {
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private frame = 0;

  readonly brand = environment.brand;
  readonly menuOpen = signal(false);
  readonly accountOpen = signal(false);
  readonly scrolled = signal(false);

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.scheduleScrollUpdate());
  }

  ngAfterViewInit(): void {
    this.scheduleScrollUpdate();
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.scheduleScrollUpdate();
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.scheduleScrollUpdate();
  }

  ngOnDestroy(): void {
    if (this.frame) {
      cancelAnimationFrame(this.frame);
    }
  }

  private scheduleScrollUpdate(): void {
    if (this.frame) {
      return;
    }

    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.updateScrollState();
    });
  }

  private updateScrollState(): void {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const raw = max > 0 ? window.scrollY / max : 0;
    const progress = Math.min(Math.max(raw, 0), 1);
    // Curva ease-out: el header se oscurece rápido al inicio y completa al final.
    const eased = 1 - Math.pow(1 - progress, 2);

    this.host.nativeElement.style.setProperty('--header-scroll', eased.toFixed(4));
    this.scrolled.set(window.scrollY > 10);
  }

  toggleMenu(): void {
    this.menuOpen.update((value) => !value);
    this.accountOpen.set(false);
  }

  toggleAccount(): void {
    this.accountOpen.update((value) => !value);
  }

  closeMenus(): void {
    this.menuOpen.set(false);
    this.accountOpen.set(false);
  }

  logout(): void {
    this.auth.logout().subscribe({
      next: () => {
        this.closeMenus();
        this.router.navigateByUrl('/');
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Sesión cerrada',
          showConfirmButton: false,
          timer: 1600,
          timerProgressBar: true,
        });
      },
    });
  }
}
