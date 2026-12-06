import { Routes } from '@angular/router';
import { adminGuard } from './guards/admin-guard';

/**
 * Rutas públicas + panel admin.
 * Las páginas se cargan de forma diferida para mantener ligera la carga inicial
 * (el fondo 3D con Three.js solo se descarga en la página de inicio).
 */
export const routes: Routes = [
  {
    path: '',
    title: 'InkPro | Impresoras, tintas y servicio técnico',
    loadComponent: () => import('./pages/public/home/home').then((m) => m.Home),
  },
  {
    path: 'tienda',
    title: 'Tienda | InkPro',
    loadComponent: () =>
      import('./pages/public/products/products').then((m) => m.Products),
  },
  {
    path: 'producto/:id',
    title: 'Detalle del producto | InkPro',
    loadComponent: () =>
      import('./pages/public/product-detail/product-detail').then((m) => m.ProductDetail),
  },
  {
    path: 'carrito',
    title: 'Carrito y checkout | InkPro',
    loadComponent: () => import('./pages/public/cart/cart').then((m) => m.Cart),
  },
  {
    path: 'alquiler',
    title: 'Alquiler de impresoras | InkPro',
    loadComponent: () =>
      import('./pages/public/rentals/rentals').then((m) => m.Rentals),
  },
  {
    path: 'servicio-tecnico',
    title: 'Servicio técnico a domicilio | InkPro',
    loadComponent: () =>
      import('./pages/public/technical-service/technical-service').then(
        (m) => m.TechnicalService,
      ),
  },
  {
    path: 'contacto',
    title: 'Contacto | InkPro',
    loadComponent: () =>
      import('./pages/public/contact/contact').then((m) => m.Contact),
  },
  {
    path: 'login',
    title: 'Iniciar sesión | InkPro',
    loadComponent: () => import('./pages/public/login/login').then((m) => m.Login),
  },
  {
    path: 'registro',
    title: 'Crear cuenta | InkPro',
    loadComponent: () =>
      import('./pages/public/register/register').then((m) => m.Register),
  },
  {
    path: 'admin',
    title: 'Panel de administración | InkPro',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./pages/private/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'not-found',
    title: 'Página no encontrada | InkPro',
    loadComponent: () =>
      import('./pages/public/not-found/not-found').then((m) => m.NotFound),
  },

  // Compatibilidad con rutas del proyecto anterior.
  { path: 'products', redirectTo: 'tienda', pathMatch: 'full' },
  { path: 'product/:id', redirectTo: 'producto/:id' },
  { path: 'cart', redirectTo: 'carrito', pathMatch: 'full' },
  { path: 'contact', redirectTo: 'contacto', pathMatch: 'full' },
  { path: 'dashboard', redirectTo: 'admin', pathMatch: 'full' },
  { path: 'allProducts', redirectTo: 'admin', pathMatch: 'full' },
  { path: 'createProduct', redirectTo: 'admin', pathMatch: 'full' },
  { path: 'allUsers', redirectTo: 'admin', pathMatch: 'full' },

  { path: '**', redirectTo: 'not-found' },
];
