import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { CarritoItem, Producto } from '../core/models';

const CART_KEY = 'inkpro_cart';

function readCart(): CarritoItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Carrito persistente en localStorage, basado en signals. */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly _items = signal<CarritoItem[]>(readCart());

  readonly items = this._items.asReadonly();
  readonly count = computed(() =>
    this._items().reduce((total, item) => total + item.cantidad, 0),
  );
  readonly subtotal = computed(() =>
    this._items().reduce((total, item) => total + item.producto.precio * item.cantidad, 0),
  );
  readonly isEmpty = computed(() => this._items().length === 0);

  constructor() {
    effect(() => {
      localStorage.setItem(CART_KEY, JSON.stringify(this._items()));
    });
  }

  /** Agrega un producto respetando el stock disponible. */
  add(producto: Producto, cantidad = 1): boolean {
    if (!producto.disponible || producto.stock <= 0) return false;

    const current = this._items();
    const existing = current.find((item) => item.producto._id === producto._id);
    const max = producto.stock;

    if (existing) {
      const nextQty = Math.min(existing.cantidad + cantidad, max);
      this._items.set(
        current.map((item) =>
          item.producto._id === producto._id ? { ...item, cantidad: nextQty } : item,
        ),
      );
      return true;
    }

    this._items.set([...current, { producto, cantidad: Math.min(cantidad, max) }]);
    return true;
  }

  updateQuantity(productId: string, cantidad: number): void {
    this._items.set(
      this._items()
        .map((item) =>
          item.producto._id === productId
            ? {
                ...item,
                cantidad: Math.max(1, Math.min(cantidad, item.producto.stock)),
              }
            : item,
        )
        .filter((item) => item.cantidad > 0),
    );
  }

  remove(productId: string): void {
    this._items.set(this._items().filter((item) => item.producto._id !== productId));
  }

  clear(): void {
    this._items.set([]);
  }
}
