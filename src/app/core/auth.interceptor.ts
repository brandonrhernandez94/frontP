import { HttpInterceptorFn } from '@angular/common/http';

const TOKEN_KEY = 'inkpro_token';

/**
 * Envía cookies (JWT httpOnly) y, si existe, el token Bearer.
 * Así funcionan tanto el flujo por cookie como el de clientes externos.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem(TOKEN_KEY);

  const authReq = req.clone({
    withCredentials: true,
    setHeaders: token ? { Authorization: `Bearer ${token}` } : {},
  });

  return next(authReq);
};
