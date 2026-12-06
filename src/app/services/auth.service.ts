import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap, finalize, catchError, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { LoginData, Usuario } from '../core/models';

const USER_KEY = 'inkpro_user';
const TOKEN_KEY = 'inkpro_token';

function readUser(): Usuario | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as Usuario) : null;
  } catch {
    return null;
  }
}

/**
 * Sesión del usuario.
 * El backend entrega un JWT (cookie httpOnly + token en el body).
 * Guardamos usuario y token para restaurar la sesión al recargar.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);

  readonly user = signal<Usuario | null>(readUser());
  readonly isLogged = computed(() => this.user() !== null);
  readonly isAdmin = computed(() => this.user()?.rol === 'admin');

  login(correo: string, contrasena: string): Observable<LoginData> {
    return this.api
      .post<LoginData>('/usuarios/login', { correo, contrasena })
      .pipe(tap((session) => this.saveSession(session)));
  }

  registro(payload: {
    nombre: string;
    correo: string;
    contrasena: string;
    telefono?: string;
  }): Observable<LoginData> {
    return this.api
      .post<LoginData>('/usuarios/registro', payload)
      .pipe(tap((session) => this.saveSession(session)));
  }

  logout(): Observable<unknown> {
    return this.api.post('/usuarios/logout').pipe(
      catchError(() => of(null)),
      finalize(() => this.clearSession()),
    );
  }

  updateProfile(payload: { nombre?: string; telefono?: string }): Observable<Usuario> {
    return this.api
      .patch<Usuario>('/usuarios/perfil', payload)
      .pipe(tap((usuario) => this.updateUser(usuario)));
  }

  refreshProfile(): Observable<Usuario | null> {
    if (!this.isLogged()) return of(null);

    return this.api.get<Usuario>('/usuarios/perfil').pipe(
      tap((usuario) => this.updateUser(usuario)),
      catchError(() => {
        this.clearSession();
        return of(null);
      }),
    );
  }

  private saveSession(session: LoginData): void {
    localStorage.setItem(USER_KEY, JSON.stringify(session.usuario));
    localStorage.setItem(TOKEN_KEY, session.token);
    this.user.set(session.usuario);
  }

  private updateUser(usuario: Usuario): void {
    localStorage.setItem(USER_KEY, JSON.stringify(usuario));
    this.user.set(usuario);
  }

  private clearSession(): void {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    this.user.set(null);
  }
}
