import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ProductCard } from '../../../components/product-card/product-card';
import { RevealDirective } from '../../../core/reveal.directive';
import { CATEGORIAS, Producto } from '../../../core/models';
import { ProductService } from '../../../services/product.service';

interface Filtros {
  categoria: string;
  marca: string;
  q: string;
  sort: string;
  page: number;
  disponible: boolean;
}

const FILTROS_INICIALES: Filtros = {
  categoria: 'todas',
  marca: 'todas',
  q: '',
  sort: 'recientes',
  page: 1,
  disponible: false,
};

@Component({
  selector: 'app-products',
  imports: [RouterLink, ProductCard, RevealDirective],
  templateUrl: './products.html',
  styleUrl: './products.css',
})
export class Products {
  private readonly productService = inject(ProductService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly categorias = CATEGORIAS;
  readonly sortOptions = [
    { value: 'recientes', label: 'Más recientes' },
    { value: 'precio-asc', label: 'Precio: menor a mayor' },
    { value: 'precio-desc', label: 'Precio: mayor a menor' },
    { value: 'nombre', label: 'Nombre (A-Z)' },
    { value: 'stock', label: 'Mayor stock' },
  ];

  readonly productos = signal<Producto[]>([]);
  readonly marcas = signal<string[]>([]);
  readonly filtros = signal<Filtros>({ ...FILTROS_INICIALES });
  readonly search = signal('');
  readonly loading = signal(true);
  readonly error = signal('');
  readonly meta = signal({ total: 0, page: 1, limit: 12, pages: 1 });
  readonly pages = computed(() =>
    Array.from({ length: Math.max(0, this.meta().pages) }, (_value, index) => index + 1),
  );

  private readonly busqueda$ = new Subject<string>();

  constructor() {
    // La URL es la fuente de verdad: los filtros se pueden compartir o recargar.
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const filtros: Filtros = {
        categoria: params.get('categoria') || 'todas',
        marca: params.get('marca') || 'todas',
        q: params.get('q') || '',
        sort: params.get('sort') || 'recientes',
        page: Math.max(1, Number(params.get('page')) || 1),
        disponible: params.get('disponible') === 'true',
      };

      this.filtros.set(filtros);
      this.search.set(filtros.q);
      this.cargar();
    });

    this.busqueda$
      .pipe(debounceTime(380), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((q) => this.actualizarQuery({ q, page: 1 }));

    this.cargarMarcas();
  }

  aplicarCategoria(categoria: string): void {
    this.actualizarQuery({ categoria, page: 1 });
  }

  aplicarMarca(event: Event): void {
    const marca = (event.target as HTMLSelectElement).value;
    this.actualizarQuery({ marca, page: 1 });
  }

  aplicarOrden(event: Event): void {
    const sort = (event.target as HTMLSelectElement).value;
    this.actualizarQuery({ sort, page: 1 });
  }

  alternarDisponibles(event: Event): void {
    const disponible = (event.target as HTMLInputElement).checked;
    this.actualizarQuery({ disponible, page: 1 });
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.search.set(value);
    this.busqueda$.next(value.trim());
  }

  onSubmitSearch(event: Event): void {
    event.preventDefault();
    this.actualizarQuery({ q: this.search().trim(), page: 1 });
  }

  limpiar(): void {
    this.router.navigate(['/tienda']);
  }

  irPagina(page: number): void {
    if (page < 1 || page > this.meta().pages || page === this.meta().page) return;
    this.actualizarQuery({ page });
    window.scrollTo({ top: 260, behavior: 'smooth' });
  }

  reintentar(): void {
    this.cargar();
  }

  trackById(_index: number, producto: Producto): string {
    return producto._id;
  }

  private cargar(): void {
    const f = this.filtros();
    this.loading.set(true);
    this.error.set('');

    this.productService
      .getProductosPage({
        categoria: f.categoria,
        marca: f.marca,
        q: f.q,
        sort: f.sort,
        page: f.page,
        limit: 12,
        disponible: f.disponible ? true : undefined,
      })
      .subscribe({
        next: (response) => {
          this.productos.set(response.data);
          this.meta.set(
            response.meta ?? {
              total: response.data.length,
              page: f.page,
              limit: 12,
              pages: 1,
            },
          );
          this.loading.set(false);
        },
        error: (error: Error) => {
          this.error.set(error.message);
          this.productos.set([]);
          this.loading.set(false);
        },
      });
  }

  private cargarMarcas(): void {
    this.productService.getMeta().subscribe({
      next: (meta) => this.marcas.set(meta.marcas),
      error: () => this.marcas.set([]),
    });
  }

  private actualizarQuery(patch: Partial<Filtros>): void {
    const next = { ...this.filtros(), ...patch };
    const queryParams: Record<string, string | number | null> = {};

    if (next.categoria !== 'todas') queryParams['categoria'] = next.categoria;
    if (next.marca !== 'todas') queryParams['marca'] = next.marca;
    if (next.q) queryParams['q'] = next.q;
    if (next.sort !== 'recientes') queryParams['sort'] = next.sort;
    if (next.disponible) queryParams['disponible'] = 'true';
    if (next.page > 1) queryParams['page'] = next.page;

    this.router.navigate(['/tienda'], { queryParams });
  }
}
