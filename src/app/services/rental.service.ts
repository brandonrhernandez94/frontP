import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../core/api.service';
import {
  EstadoSolicitudAlquiler,
  ImpresoraAlquiler,
  SolicitudAlquiler,
} from '../core/models';

export interface SolicitudAlquilerPayload {
  nombre: string;
  correo: string;
  telefono: string;
  impresora: string;
  plan: 'semanal' | 'mensual';
  duracion: string;
  mensaje?: string;
}

@Injectable({ providedIn: 'root' })
export class RentalService {
  private readonly api = inject(ApiService);

  getImpresoras(filtros: Record<string, string | boolean> = {}): Observable<ImpresoraAlquiler[]> {
    return this.api.get<ImpresoraAlquiler[]>('/alquileres', filtros);
  }

  getImpresora(id: string): Observable<ImpresoraAlquiler> {
    return this.api.get<ImpresoraAlquiler>(`/alquileres/${id}`);
  }

  crearImpresora(impresora: Partial<ImpresoraAlquiler>): Observable<ImpresoraAlquiler> {
    return this.api.post<ImpresoraAlquiler>('/alquileres', impresora);
  }

  actualizarImpresora(
    id: string,
    impresora: Partial<ImpresoraAlquiler>,
  ): Observable<ImpresoraAlquiler> {
    return this.api.patch<ImpresoraAlquiler>(`/alquileres/${id}`, impresora);
  }

  eliminarImpresora(id: string): Observable<ImpresoraAlquiler> {
    return this.api.delete<ImpresoraAlquiler>(`/alquileres/${id}`);
  }

  crearSolicitud(payload: SolicitudAlquilerPayload): Observable<SolicitudAlquiler> {
    return this.api.post<SolicitudAlquiler>('/alquileres/solicitudes', payload);
  }

  getSolicitudes(): Observable<SolicitudAlquiler[]> {
    return this.api.get<SolicitudAlquiler[]>('/alquileres/solicitudes');
  }

  actualizarEstadoSolicitud(
    id: string,
    estado: EstadoSolicitudAlquiler,
  ): Observable<SolicitudAlquiler> {
    return this.api.patch<SolicitudAlquiler>(`/alquileres/solicitudes/${id}`, { estado });
  }

  eliminarSolicitud(id: string): Observable<SolicitudAlquiler> {
    return this.api.delete<SolicitudAlquiler>(`/alquileres/solicitudes/${id}`);
  }
}
