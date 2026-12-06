import { Component, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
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
export class Header {
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  private readonly router = inject(Router);

  readonly brand = environment.brand;
  readonly menuOpen = signal(false);
  readonly accountOpen = signal(false);
  readonly scrolled = signal(false);

  @HostListener('window:scroll')
  onWindowScroll(): void {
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
