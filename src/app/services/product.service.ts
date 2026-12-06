import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ApiResponse, Producto } from '../core/models';

export interface ProductoFiltros {
  categoria?: string;
  marca?: string;
  q?: string;
  disponible?: boolean;
  destacado?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly api = inject(ApiService);

  getProductos(filtros: ProductoFiltros = {}): Observable<Producto[]> {
    return this.api.get<Producto[]>('/productos', filtros as Record<string, string | number | boolean>);
  }

  /** Catálogo con metadatos de paginación (total, page, pages). */
  getProductosPage(filtros: ProductoFiltros = {}): Observable<ApiResponse<Producto[]>> {
    return this.api.getFull<Producto[]>(
      '/productos',
      filtros as Record<string, string | number | boolean>,
    );
  }

  getProducto(id: string): Observable<Producto> {
    return this.api.get<Producto>(`/productos/${id}`);
  }

  getMeta(): Observable<{ categorias: string[]; marcas: string[] }> {
    return this.api.get<{ categorias: string[]; marcas: string[] }>('/productos/meta');
  }

  crear(producto: Partial<Producto>): Observable<Producto> {
    return this.api.post<Producto>('/productos', producto);
  }

  actualizar(id: string, producto: Partial<Producto>): Observable<Producto> {
    return this.api.patch<Producto>(`/productos/${id}`, producto);
  }

  eliminar(id: string): Observable<Producto> {
    return this.api.delete<Producto>(`/productos/${id}`);
  }
}
