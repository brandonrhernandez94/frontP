import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { ProductCard } from '../../../components/product-card/product-card';
import { RevealDirective } from '../../../core/reveal.directive';
import { CATEGORIA_LABEL, Producto } from '../../../core/models';
import { CartService } from '../../../services/cart.service';
import { ProductService } from '../../../services/product.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-product-detail',
  imports: [RouterLink, CurrencyPipe, ProductCard, RevealDirective],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.css',
})
export class ProductDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly productService = inject(ProductService);
  private readonly cart = inject(CartService);

  readonly producto = signal<Producto | null>(null);
  readonly relacionados = signal<Producto[]>([]);
  readonly cantidad = signal(1);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly currency = environment.currency;

  readonly categoryLabel = computed(() => {
    const producto = this.producto();
    return producto ? (CATEGORIA_LABEL[producto.categoria] ?? producto.categoria) : '';
  });

  readonly whatsappUrl = computed(() => {
    const producto = this.producto();
    if (!producto) return `https://wa.me/${environment.whatsapp}`;
    const text = `Hola InkPro, quiero información sobre "${producto.nombre}" (${environment.currency} ${producto.precio}).`;
    return `https://wa.me/${environment.whatsapp}?text=${encodeURIComponent(text)}`;
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.error.set('No encontramos el producto solicitado.');
      this.loading.set(false);
      return;
    }

    this.cargarProducto(id);
  }

  cambiarCantidad(delta: number): void {
    const producto = this.producto();
    if (!producto) return;
    this.cantidad.set(
      Math.max(1, Math.min(this.cantidad() + delta, Math.max(1, producto.stock))),
    );
  }

  agregarAlCarrito(): void {
    const producto = this.producto();
    if (!producto) return;

    const added = this.cart.add(producto, this.cantidad());
    if (!added) {
      Swal.fire({
        icon: 'warning',
        title: 'Producto sin stock',
        text: 'Pronto tendremos más unidades disponibles.',
        confirmButtonText: 'Entendido',
      });
      return;
    }

    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: 'Agregado al carrito',
      text: `${this.cantidad()} × ${producto.nombre}`,
      showConfirmButton: false,
      timer: 1800,
      timerProgressBar: true,
    });
  }

  reintentar(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.cargarProducto(id);
  }

  onImageError(event: Event): void {
    (event.target as HTMLImageElement).src = 'assets/img/placeholder.svg';
  }

  private cargarProducto(id: string): void {
    this.loading.set(true);
    this.error.set('');

    this.productService.getProducto(id).subscribe({
      next: (producto) => {
        this.producto.set(producto);
        this.cantidad.set(1);
        this.loading.set(false);
        this.cargarRelacionados(producto);
      },
      error: (error: Error) => {
        this.error.set(error.message);
        this.loading.set(false);
      },
    });
  }

  private cargarRelacionados(producto: Producto): void {
    this.productService
      .getProductos({ categoria: producto.categoria, limit: 5 })
      .subscribe({
        next: (productos) =>
          this.relacionados.set(
            productos.filter((item) => item._id !== producto._id).slice(0, 4),
          ),
        error: () => this.relacionados.set([]),
      });
  }
}
