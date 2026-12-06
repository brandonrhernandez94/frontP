export type Categoria =
  | 'impresoras'
  | 'cartuchos'
  | 'tintas'
  | 'toners'
  | 'repuestos'
  | 'resmas'
  | 'accesorios';

export interface Producto {
  _id: string;
  nombre: string;
  descripcion: string;
  categoria: Categoria;
  marca: string;
  precio: number;
  stock: number;
  imagen: string;
  disponible: boolean;
  destacado?: boolean;
  createdAt?: string;
}

export interface ImpresoraAlquiler {
  _id: string;
  modelo: string;
  marca: string;
  descripcion: string;
  caracteristicas: string[];
  precioMes: number;
  precioSemana: number;
  disponibilidad: boolean;
  imagen: string;
  destacado?: boolean;
}

export type EstadoSolicitudAlquiler =
  | 'pendiente'
  | 'contactado'
  | 'aprobado'
  | 'rechazado';

export interface SolicitudAlquiler {
  _id: string;
  nombre: string;
  correo: string;
  telefono: string;
  impresora?: ImpresoraAlquiler | string;
  impresoraNombre: string;
  plan: 'semanal' | 'mensual';
  duracion: string;
  mensaje: string;
  estado: EstadoSolicitudAlquiler;
  createdAt: string;
}

export type EstadoServicio =
  | 'pendiente'
  | 'en_proceso'
  | 'completado'
  | 'cancelado';

export interface SolicitudServicio {
  _id: string;
  nombre: string;
  telefono: string;
  correo?: string;
  direccion: string;
  tipoFalla: string;
  marcaModelo: string;
  fechaPreferida: string;
  mensaje: string;
  estado: EstadoServicio;
  createdAt: string;
}

export type Rol = 'cliente' | 'admin';

export interface Usuario {
  _id: string;
  nombre: string;
  correo: string;
  telefono?: string;
  rol: Rol;
  createdAt?: string;
}

export interface ItemPedido {
  producto: string;
  nombre: string;
  imagen: string;
  precio: number;
  cantidad: number;
}

export type EstadoPedido =
  | 'pendiente'
  | 'pagado'
  | 'enviado'
  | 'entregado'
  | 'cancelado';

export interface Pedido {
  _id: string;
  codigo: string;
  usuario?: Usuario | string | null;
  cliente: {
    nombre: string;
    correo: string;
    telefono: string;
    direccion: string;
    ciudad: string;
    notas: string;
  };
  items: ItemPedido[];
  subtotal: number;
  envio: number;
  total: number;
  metodoPago: 'contraentrega' | 'tarjeta' | 'transferencia';
  estado: EstadoPedido;
  createdAt: string;
}

export interface CarritoItem {
  producto: Producto;
  cantidad: number;
}

export interface ApiResponse<T> {
  ok: boolean;
  msg: string;
  data: T;
  meta?: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export interface LoginData {
  usuario: Usuario;
  token: string;
}

export interface CategoriaInfo {
  value: Categoria;
  label: string;
  short: string;
  descripcion: string;
}

export const CATEGORIAS: CategoriaInfo[] = [
  {
    value: 'impresoras',
    label: 'Impresoras',
    short: 'Equipos',
    descripcion: 'Láser, inkjet y multifuncionales para cada necesidad.',
  },
  {
    value: 'cartuchos',
    label: 'Cartuchos',
    short: 'Cartuchos',
    descripcion: 'Originales y de alto rendimiento para tu equipo.',
  },
  {
    value: 'tintas',
    label: 'Tintas',
    short: 'Tintas',
    descripcion: 'Botellas y kits CMYK con colores intensos.',
  },
  {
    value: 'toners',
    label: 'Tóner',
    short: 'Tóner',
    descripcion: 'Tóner para impresoras láser de todas las marcas.',
  },
  {
    value: 'repuestos',
    label: 'Repuestos',
    short: 'Repuestos',
    descripcion: 'Fusores, rodillos y cabezales de impresión.',
  },
  {
    value: 'resmas',
    label: 'Resmas y papel',
    short: 'Papel',
    descripcion: 'Papel bond, fotográfico y especialidades.',
  },
  {
    value: 'accesorios',
    label: 'Accesorios',
    short: 'Accesorios',
    descripcion: 'Cables, kits de limpieza y complementos.',
  },
];

export const CATEGORIA_LABEL: Record<Categoria, string> = {
  impresoras: 'Impresoras',
  cartuchos: 'Cartuchos',
  tintas: 'Tintas',
  toners: 'Tóner',
  repuestos: 'Repuestos',
  resmas: 'Resmas y papel',
  accesorios: 'Accesorios',
};

export const ESTADO_ALQUILER_LABEL: Record<EstadoSolicitudAlquiler, string> = {
  pendiente: 'Pendiente',
  contactado: 'Contactado',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
};

export const ESTADO_SERVICIO_LABEL: Record<EstadoServicio, string> = {
  pendiente: 'Pendiente',
  en_proceso: 'En proceso',
  completado: 'Completado',
  cancelado: 'Cancelado',
};

export const ESTADO_PEDIDO_LABEL: Record<EstadoPedido, string> = {
  pendiente: 'Pendiente',
  pagado: 'Pagado',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

export const DURACIONES_ALQUILER = [
  '1 semana',
  '2 semanas',
  '1 mes',
  '3 meses',
  '6 meses',
  '12 meses',
];
