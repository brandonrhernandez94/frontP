import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../core/api.service';
import { Rol, Usuario } from '../core/models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly api = inject(ApiService);

  listar(): Observable<Usuario[]> {
    return this.api.get<Usuario[]>('/usuarios');
  }

  cambiarRol(id: string, rol: Rol): Observable<Usuario> {
    return this.api.patch<Usuario>(`/usuarios/${id}/rol`, { rol });
  }

  eliminar(id: string): Observable<Usuario> {
    return this.api.delete<Usuario>(`/usuarios/${id}`);
  }
}
