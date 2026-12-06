import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import Swal from 'sweetalert2';
import {
  CATEGORIA_LABEL,
  CATEGORIAS,
  Categoria,
  ESTADO_ALQUILER_LABEL,
  ESTADO_PEDIDO_LABEL,
  ESTADO_SERVICIO_LABEL,
  EstadoPedido,
  EstadoServicio,
  EstadoSolicitudAlquiler,
  ImpresoraAlquiler,
  Pedido,
  Producto,
  Rol,
  SolicitudAlquiler,
  SolicitudServicio,
  Usuario,
} from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { OrderService } from '../../../services/order.service';
import { ProductService } from '../../../services/product.service';
import { RentalService } from '../../../services/rental.service';
import { ServiceRequestService } from '../../../services/service-request.service';
import { UserService } from '../../../services/user.service';
import { AuthService } from '../../../services/auth.service';

type Tab =
  | 'resumen'
  | 'productos'
  | 'alquileres'
  | 'solicitudes'
  | 'servicio'
  | 'pedidos'
  | 'usuarios';

interface ProductoDraft {
  nombre: string;
  descripcion: string;
  categoria: Categoria;
  marca: string;
  precio: number;
  stock: number;
  imagen: string;
  disponible: boolean;
  destacado: boolean;
}

interface ImpresoraDraft {
  modelo: string;
  marca: string;
  descripcion: string;
  caracteristicas: string;
  precioMes: number;
  precioSemana: number;
  disponibilidad: boolean;
  imagen: string;
  destacado: boolean;
}

function productoVacio(): ProductoDraft {
  return {
    nombre: '',
    descripcion: '',
    categoria: 'impresoras',
    marca: '',
    precio: 0,
    stock: 0,
    imagen: 'assets/img/placeholder.svg',
    disponible: true,
    destacado: false,
  };
}

function impresoraVacia(): ImpresoraDraft {
  return {
    modelo: '',
    marca: '',
    descripcion: '',
    caracteristicas: '',
    precioMes: 0,
    precioSemana: 0,
    disponibilidad: true,
    imagen: 'assets/img/placeholder.svg',
    destacado: false,
  };
}

@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly rentalService = inject(RentalService);
  private readonly serviceRequestService = inject(ServiceRequestService);
  private readonly orderService = inject(OrderService);
  private readonly userService = inject(UserService);
  readonly auth = inject(AuthService);

  readonly tab = signal<Tab>('resumen');
  readonly loading = signal(true);
  readonly error = signal('');
  readonly actionError = signal('');

  readonly productos = signal<Producto[]>([]);
  readonly impresoras = signal<ImpresoraAlquiler[]>([]);
  readonly solicitudesAlquiler = signal<SolicitudAlquiler[]>([]);
  readonly solicitudesServicio = signal<SolicitudServicio[]>([]);
  readonly pedidos = signal<Pedido[]>([]);
  readonly usuarios = signal<Usuario[]>([]);

  readonly categorias = CATEGORIAS;
  readonly categoriaLabel = CATEGORIA_LABEL;
  readonly estadoAlquilerLabel = ESTADO_ALQUILER_LABEL;
  readonly estadoServicioLabel = ESTADO_SERVICIO_LABEL;
  readonly estadoPedidoLabel = ESTADO_PEDIDO_LABEL;
  readonly currency = environment.currency;

  readonly totalVentas = computed(() =>
    this.pedidos()
      .filter((pedido) => pedido.estado !== 'cancelado')
      .reduce((sum, pedido) => sum + pedido.total, 0),
  );
  readonly pedidosPendientes = computed(
    () => this.pedidos().filter((pedido) => pedido.estado === 'pendiente').length,
  );
  readonly solicitudesPendientes = computed(
    () =>
      this.solicitudesAlquiler().filter((s) => s.estado === 'pendiente').length +
      this.solicitudesServicio().filter((s) => s.estado === 'pendiente').length,
  );
  readonly stockBajo = computed(
    () => this.productos().filter((producto) => producto.stock <= 5).length,
  );
  readonly clientes = computed(
    () => this.usuarios().filter((usuario) => usuario.rol === 'cliente').length,
  );
  readonly pedidosRecientes = computed(() => this.pedidos().slice(0, 5));

  productoDraft: ProductoDraft = productoVacio();
  editandoProducto: string | null = null;
  productoFormOpen = false;

  impresoraDraft: ImpresoraDraft = impresoraVacia();
  editandoImpresora: string | null = null;
  impresoraFormOpen = false;

  ngOnInit(): void {
    this.cargarTodo();
  }

  cambiarTab(tab: Tab): void {
    this.tab.set(tab);
    this.actionError.set('');
  }

  recargar(): void {
    this.cargarTodo();
  }

  // ---------- Productos ----------
  nuevoProducto(): void {
    this.productoDraft = productoVacio();
    this.editandoProducto = null;
    this.productoFormOpen = true;
  }

  editarProducto(producto: Producto): void {
    this.productoDraft = {
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      categoria: producto.categoria,
      marca: producto.marca,
      precio: producto.precio,
      stock: producto.stock,
      imagen: producto.imagen,
      disponible: producto.disponible,
      destacado: Boolean(producto.destacado),
    };
    this.editandoProducto = producto._id;
    this.productoFormOpen = true;
  }

  cancelarProducto(): void {
    this.productoFormOpen = false;
    this.editandoProducto = null;
    this.productoDraft = productoVacio();
  }

  guardarProducto(): void {
    this.actionError.set('');
    if (!this.productoDraft.nombre.trim() || !this.productoDraft.descripcion.trim()) {
      this.actionError.set('El nombre y la descripción son obligatorios.');
      return;
    }
    if (this.productoDraft.precio <= 0) {
      this.actionError.set('El precio debe ser mayor a 0.');
      return;
    }

    const payload = { ...this.productoDraft };
    const editando = this.editandoProducto;
    const request$ = editando
      ? this.productService.actualizar(editando, payload)
      : this.productService.crear(payload);

    request$.subscribe({
      next: () => {
        this.cancelarProducto();
        this.notificar(editando ? 'Producto actualizado' : 'Producto creado');
        this.cargarProductos();
      },
      error: (error: Error) => this.actionError.set(error.message),
    });
  }

  eliminarProducto(producto: Producto): void {
    void this.confirmar(`¿Eliminar "${producto.nombre}"?`).then((ok) => {
      if (!ok) return;
      this.productService.eliminar(producto._id).subscribe({
        next: () => {
          this.notificar('Producto eliminado');
          this.cargarProductos();
        },
        error: (error: Error) => this.actionError.set(error.message),
      });
    });
  }

  imagenProductoError(event: Event): void {
    (event.target as HTMLImageElement).src = 'assets/img/placeholder.svg';
  }

  // ---------- Impresoras en alquiler ----------
  nuevaImpresora(): void {
    this.impresoraDraft = impresoraVacia();
    this.editandoImpresora = null;
    this.impresoraFormOpen = true;
  }

  editarImpresora(impresora: ImpresoraAlquiler): void {
    this.impresoraDraft = {
      modelo: impresora.modelo,
      marca: impresora.marca,
      descripcion: impresora.descripcion,
      caracteristicas: impresora.caracteristicas.join(', '),
      precioMes: impresora.precioMes,
      precioSemana: impresora.precioSemana,
      disponibilidad: impresora.disponibilidad,
      imagen: impresora.imagen,
      destacado: Boolean(impresora.destacado),
    };
    this.editandoImpresora = impresora._id;
    this.impresoraFormOpen = true;
  }

  cancelarImpresora(): void {
    this.impresoraFormOpen = false;
    this.editandoImpresora = null;
    this.impresoraDraft = impresoraVacia();
  }

  guardarImpresora(): void {
    this.actionError.set('');
    if (!this.impresoraDraft.modelo.trim() || !this.impresoraDraft.marca.trim()) {
      this.actionError.set('El modelo y la marca son obligatorios.');
      return;
    }
    if (this.impresoraDraft.precioMes <= 0 || this.impresoraDraft.precioSemana <= 0) {
      this.actionError.set('Los precios mensual y semanal deben ser mayores a 0.');
      return;
    }

    const payload = {
      modelo: this.impresoraDraft.modelo,
      marca: this.impresoraDraft.marca,
      descripcion: this.impresoraDraft.descripcion,
      caracteristicas: this.impresoraDraft.caracteristicas
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      precioMes: this.impresoraDraft.precioMes,
      precioSemana: this.impresoraDraft.precioSemana,
      disponibilidad: this.impresoraDraft.disponibilidad,
      imagen: this.impresoraDraft.imagen,
      destacado: this.impresoraDraft.destacado,
    };

    const request$ = this.editandoImpresora
      ? this.rentalService.actualizarImpresora(this.editandoImpresora, payload)
      : this.rentalService.crearImpresora(payload);
    const editando = this.editandoImpresora;

    request$.subscribe({
      next: () => {
        this.cancelarImpresora();
        this.notificar(editando ? 'Impresora actualizada' : 'Impresora publicada');
        this.cargarImpresoras();
      },
      error: (error: Error) => this.actionError.set(error.message),
    });
  }

  eliminarImpresora(impresora: ImpresoraAlquiler): void {
    void this.confirmar(`¿Eliminar ${impresora.marca} ${impresora.modelo}?`).then((ok) => {
      if (!ok) return;
      this.rentalService.eliminarImpresora(impresora._id).subscribe({
        next: () => {
          this.notificar('Impresora eliminada');
          this.cargarImpresoras();
        },
        error: (error: Error) => this.actionError.set(error.message),
      });
    });
  }

  // ---------- Solicitudes ----------
  cambiarEstadoAlquiler(
    solicitud: SolicitudAlquiler,
    estado: EstadoSolicitudAlquiler,
  ): void {
    this.rentalService.actualizarEstadoSolicitud(solicitud._id, estado).subscribe({
      next: () => {
        this.solicitudesAlquiler.update((items) =>
          items.map((item) => (item._id === solicitud._id ? { ...item, estado } : item)),
        );
        this.notificar('Estado actualizado');
      },
      error: (error: Error) => this.actionError.set(error.message),
    });
  }

  cambiarEstadoServicio(solicitud: SolicitudServicio, estado: EstadoServicio): void {
    this.serviceRequestService.actualizarEstado(solicitud._id, estado).subscribe({
      next: () => {
        this.solicitudesServicio.update((items) =>
          items.map((item) => (item._id === solicitud._id ? { ...item, estado } : item)),
        );
        this.notificar('Estado actualizado');
      },
      error: (error: Error) => this.actionError.set(error.message),
    });
  }

  eliminarSolicitudAlquiler(solicitud: SolicitudAlquiler): void {
    void this.confirmar('¿Eliminar esta solicitud de alquiler?').then((ok) => {
      if (!ok) return;
      this.rentalService.eliminarSolicitud(solicitud._id).subscribe({
        next: () => {
          this.solicitudesAlquiler.update((items) =>
            items.filter((item) => item._id !== solicitud._id),
          );
          this.notificar('Solicitud eliminada');
        },
        error: (error: Error) => this.actionError.set(error.message),
      });
    });
  }

  eliminarSolicitudServicio(solicitud: SolicitudServicio): void {
    void this.confirmar('¿Eliminar esta solicitud de servicio?').then((ok) => {
      if (!ok) return;
      this.serviceRequestService.eliminar(solicitud._id).subscribe({
        next: () => {
          this.solicitudesServicio.update((items) =>
            items.filter((item) => item._id !== solicitud._id),
          );
          this.notificar('Solicitud eliminada');
        },
        error: (error: Error) => this.actionError.set(error.message),
      });
    });
  }

  // ---------- Pedidos ----------
  cambiarEstadoPedido(pedido: Pedido, estado: EstadoPedido): void {
    this.orderService.actualizarEstado(pedido._id, estado).subscribe({
      next: () => {
        this.pedidos.update((items) =>
          items.map((item) => (item._id === pedido._id ? { ...item, estado } : item)),
        );
        this.notificar('Pedido actualizado');
      },
      error: (error: Error) => this.actionError.set(error.message),
    });
  }

  eliminarPedido(pedido: Pedido): void {
    void this.confirmar(`¿Eliminar el pedido ${pedido.codigo}?`).then((ok) => {
      if (!ok) return;
      this.orderService.eliminar(pedido._id).subscribe({
        next: () => {
          this.pedidos.update((items) => items.filter((item) => item._id !== pedido._id));
          this.notificar('Pedido eliminado');
        },
        error: (error: Error) => this.actionError.set(error.message),
      });
    });
  }

  // ---------- Usuarios ----------
  cambiarRol(usuario: Usuario, rol: Rol): void {
    this.userService.cambiarRol(usuario._id, rol).subscribe({
      next: () => {
        this.usuarios.update((items) =>
          items.map((item) => (item._id === usuario._id ? { ...item, rol } : item)),
        );
        this.notificar('Rol actualizado');
      },
      error: (error: Error) => this.actionError.set(error.message),
    });
  }

  eliminarUsuario(usuario: Usuario): void {
    if (usuario._id === this.auth.user()?._id) {
      this.actionError.set('No puedes eliminar tu propia cuenta desde el panel.');
      return;
    }

    void this.confirmar(`¿Eliminar la cuenta de ${usuario.nombre}?`).then((ok) => {
      if (!ok) return;
      this.userService.eliminar(usuario._id).subscribe({
        next: () => {
          this.usuarios.update((items) =>
            items.filter((item) => item._id !== usuario._id),
          );
          this.notificar('Usuario eliminado');
        },
        error: (error: Error) => this.actionError.set(error.message),
      });
    });
  }

  // ---------- Utilidades ----------
  private cargarTodo(): void {
    this.loading.set(true);
    this.error.set('');

    forkJoin({
      productos: this.productService.getProductos({ limit: 100 }),
      impresoras: this.rentalService.getImpresoras(),
      solicitudesAlquiler: this.rentalService.getSolicitudes(),
      solicitudesServicio: this.serviceRequestService.listar(),
      pedidos: this.orderService.listar(),
      usuarios: this.userService.listar(),
    }).subscribe({
      next: (data) => {
        this.productos.set(data.productos);
        this.impresoras.set(data.impresoras);
        this.solicitudesAlquiler.set(data.solicitudesAlquiler);
        this.solicitudesServicio.set(data.solicitudesServicio);
        this.pedidos.set(data.pedidos);
        this.usuarios.set(data.usuarios);
        this.loading.set(false);
      },
      error: (error: Error) => {
        this.error.set(error.message);
        this.loading.set(false);
      },
    });
  }

  private cargarProductos(): void {
    this.productService.getProductos({ limit: 100 }).subscribe({
      next: (productos) => this.productos.set(productos),
      error: (error: Error) => this.actionError.set(error.message),
    });
  }

  private cargarImpresoras(): void {
    this.rentalService.getImpresoras().subscribe({
      next: (impresoras) => this.impresoras.set(impresoras),
      error: (error: Error) => this.actionError.set(error.message),
    });
  }

  private notificar(titulo: string): void {
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: titulo,
      showConfirmButton: false,
      timer: 1600,
      timerProgressBar: true,
    });
  }

  private confirmar(texto: string): Promise<boolean> {
    return Swal.fire({
      icon: 'warning',
      title: texto,
      text: 'Esta acción no se puede deshacer.',
      showCancelButton: true,
      confirmButtonText: 'Sí, continuar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#d92d4b',
    }).then((result) => result.isConfirmed);
  }
}
