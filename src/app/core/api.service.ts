import { HttpClient, HttpParams } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, finalize, map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { ApiResponse } from './models';

type QueryValue = string | number | boolean | null | undefined;

/**
 * Capa base para consumir la API.
 * - Añade la URL base.
 * - Convierte la respuesta { ok, msg, data } en data.
 * - Normaliza los errores para que las páginas muestren mensajes claros.
 * - Lleva un contador global de peticiones activas (loading).
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  readonly baseUrl = environment.apiUrl;

  private readonly activeRequests = signal(0);
  readonly loading = computed(() => this.activeRequests() > 0);

  get<T>(path: string, query?: Record<string, QueryValue>): Observable<T> {
    return this.handle<T>(this.http.get<ApiResponse<T>>(`${this.baseUrl}${path}`, { params: this.buildParams(query) }));
  }

  /**
   * Igual que get(), pero conserva la respuesta completa (ok, msg, data, meta).
   * Se usa en el catálogo para leer la paginación.
   */
  getFull<T>(path: string, query?: Record<string, QueryValue>): Observable<ApiResponse<T>> {
    this.activeRequests.update((value) => value + 1);

    return this.http
      .get<ApiResponse<T>>(`${this.baseUrl}${path}`, { params: this.buildParams(query) })
      .pipe(
        finalize(() => this.activeRequests.update((value) => Math.max(0, value - 1))),
        catchError((error: unknown) => {
          const httpError = error as {
            status?: number;
            error?: { msg?: string; details?: string[] };
            message?: string;
          };

          let message =
            httpError?.error?.msg || httpError?.message || 'Ocurrió un error inesperado';

          if (httpError?.status === 0) {
            message =
              'No pudimos conectar con el servidor. Verifica que el backend esté en ejecución.';
          } else if (httpError?.error?.details?.length) {
            message = `${message}: ${httpError.error.details.join(' · ')}`;
          }

          return throwError(() => new Error(message));
        }),
      );
  }

  private buildParams(query?: Record<string, QueryValue>): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return params;
  }

  post<T>(path: string, body: unknown = {}): Observable<T> {
    return this.handle<T>(this.http.post<ApiResponse<T>>(`${this.baseUrl}${path}`, body));
  }

  patch<T>(path: string, body: unknown = {}): Observable<T> {
    return this.handle<T>(this.http.patch<ApiResponse<T>>(`${this.baseUrl}${path}`, body));
  }

  put<T>(path: string, body: unknown = {}): Observable<T> {
    return this.handle<T>(this.http.put<ApiResponse<T>>(`${this.baseUrl}${path}`, body));
  }

  delete<T>(path: string): Observable<T> {
    return this.handle<T>(this.http.delete<ApiResponse<T>>(`${this.baseUrl}${path}`));
  }

  private handle<T>(source: Observable<ApiResponse<T>>): Observable<T> {
    this.activeRequests.update((value) => value + 1);

    return source.pipe(
      finalize(() => this.activeRequests.update((value) => Math.max(0, value - 1))),
      map((response) => {
        if (!response.ok) throw new Error(response.msg || 'La operación no se pudo completar');
        return response.data;
      }),
      catchError((error: unknown) => {
        const httpError = error as {
          status?: number;
          error?: { msg?: string; details?: string[] };
          message?: string;
        };

        let message = httpError?.error?.msg || httpError?.message || 'Ocurrió un error inesperado';

        if (httpError?.status === 0) {
          message =
            'No pudimos conectar con el servidor. Verifica que el backend esté en ejecución.';
        } else if (httpError?.error?.details?.length) {
          message = `${message}: ${httpError.error.details.join(' · ')}`;
        }

        return throwError(() => new Error(message));
      }),
    );
  }
}
