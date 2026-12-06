import { CurrencyPipe } from '@angular/common';
import { Component, Input, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { CATEGORIA_LABEL, Producto } from '../../core/models';
import { CartService } from '../../services/cart.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-product-card',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './product-card.html',
  styleUrl: './product-card.css',
})
export class ProductCard {
  @Input({ required: true }) producto!: Producto;

  private readonly cart = inject(CartService);
  readonly currency = environment.currency;

  get categoryLabel(): string {
    return CATEGORIA_LABEL[this.producto.categoria] ?? this.producto.categoria;
  }

  addToCart(): void {
    const added = this.cart.add(this.producto);

    if (!added) {
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'warning',
        title: 'Producto sin stock',
        text: 'Pronto tendremos más unidades disponibles.',
        showConfirmButton: false,
        timer: 2200,
      });
      return;
    }

    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: 'Agregado al carrito',
      text: this.producto.nombre,
      showConfirmButton: false,
      timer: 1600,
      timerProgressBar: true,
    });
  }

  onImageError(event: Event): void {
    const image = event.target as HTMLImageElement;
    image.src = 'assets/img/placeholder.svg';
  }
}
