import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../core/api.service';
import {
  EstadoServicio,
  SolicitudServicio,
} from '../core/models';

export interface SolicitudServicioPayload {
  nombre: string;
  telefono: string;
  correo?: string;
  direccion: string;
  tipoFalla: string;
  marcaModelo: string;
  fechaPreferida: string;
  mensaje?: string;
}

@Injectable({ providedIn: 'root' })
export class ServiceRequestService {
  private readonly api = inject(ApiService);

  crear(payload: SolicitudServicioPayload): Observable<SolicitudServicio> {
    return this.api.post<SolicitudServicio>('/servicio-tecnico', payload);
  }

  listar(): Observable<SolicitudServicio[]> {
    return this.api.get<SolicitudServicio[]>('/servicio-tecnico');
  }

  actualizarEstado(id: string, estado: EstadoServicio): Observable<SolicitudServicio> {
    return this.api.patch<SolicitudServicio>(`/servicio-tecnico/${id}`, { estado });
  }

  eliminar(id: string): Observable<SolicitudServicio> {
    return this.api.delete<SolicitudServicio>(`/servicio-tecnico/${id}`);
  }
}
