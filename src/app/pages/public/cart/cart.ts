import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CarritoItem, Pedido } from '../../../core/models';
import { AuthService } from '../../../services/auth.service';
import { CartService } from '../../../services/cart.service';
import { OrderService } from '../../../services/order.service';
import { environment } from '../../../../environments/environment';

type MetodoPago = 'contraentrega' | 'tarjeta' | 'transferencia';

@Component({
  selector: 'app-cart',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe],
  templateUrl: './cart.html',
  styleUrl: './cart.css',
})
export class Cart {
  private readonly cart = inject(CartService);
  private readonly orderService = inject(OrderService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly items = this.cart.items;
  readonly subtotal = this.cart.subtotal;
  readonly isEmpty = this.cart.isEmpty;
  readonly count = this.cart.count;
  readonly currency = environment.currency;
  readonly envio = 0;

  readonly total = computed(() => this.subtotal() + this.envio);
  readonly enviando = signal(false);
  readonly error = signal('');
  readonly pedido = signal<Pedido | null>(null);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    correo: ['', [Validators.required, Validators.email]],
    telefono: ['', [Validators.required, Validators.minLength(7)]],
    direccion: ['', [Validators.required, Validators.minLength(5)]],
    ciudad: [''],
    notas: [''],
    metodoPago: this.fb.nonNullable.control<MetodoPago>('contraentrega'),
  });

  constructor() {
    const usuario = this.auth.user();
    if (usuario) {
      this.form.patchValue({
        nombre: usuario.nombre,
        correo: usuario.correo,
        telefono: usuario.telefono ?? '',
      });
    }
  }

  lineTotal(item: CarritoItem): number {
    return item.producto.precio * item.cantidad;
  }

  cambiarCantidad(item: CarritoItem, delta: number): void {
    this.cart.updateQuantity(item.producto._id, item.cantidad + delta);
  }

  quitar(item: CarritoItem): void {
    this.cart.remove(item.producto._id);
  }

  vaciar(): void {
    this.cart.clear();
  }

  campoInvalido(campo: 'nombre' | 'correo' | 'telefono' | 'direccion'): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  confirmar(): void {
    this.error.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Revisa los campos marcados antes de confirmar el pedido.');
      return;
    }

    if (this.items().length === 0) {
      this.error.set('Tu carrito está vacío.');
      return;
    }

    this.enviando.set(true);
    const values = this.form.getRawValue();

    this.orderService
      .crear({
        items: this.items().map((item) => ({
          producto: item.producto._id,
          cantidad: item.cantidad,
        })),
        cliente: {
          nombre: values.nombre,
          correo: values.correo,
          telefono: values.telefono,
          direccion: values.direccion,
          ciudad: values.ciudad,
          notas: values.notas,
        },
        metodoPago: values.metodoPago,
      })
      .subscribe({
        next: (pedido) => {
          this.pedido.set(pedido);
          this.cart.clear();
          this.enviando.set(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        error: (error: Error) => {
          this.error.set(error.message);
          this.enviando.set(false);
        },
      });
  }

  nuevoPedido(): void {
    this.pedido.set(null);
    this.form.reset({ metodoPago: 'contraentrega' });
  }
}
