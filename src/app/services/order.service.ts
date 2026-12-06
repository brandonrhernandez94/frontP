import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../core/api.service';
import { EstadoPedido, Pedido } from '../core/models';

export interface PedidoPayload {
  items: { producto: string; cantidad: number }[];
  cliente: {
    nombre: string;
    correo: string;
    telefono: string;
    direccion: string;
    ciudad?: string;
    notas?: string;
  };
  metodoPago: 'contraentrega' | 'tarjeta' | 'transferencia';
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly api = inject(ApiService);

  crear(payload: PedidoPayload): Observable<Pedido> {
    return this.api.post<Pedido>('/pedidos', payload);
  }

  misPedidos(): Observable<Pedido[]> {
    return this.api.get<Pedido[]>('/pedidos/mios');
  }

  listar(): Observable<Pedido[]> {
    return this.api.get<Pedido[]>('/pedidos');
  }

  actualizarEstado(id: string, estado: EstadoPedido): Observable<Pedido> {
    return this.api.patch<Pedido>(`/pedidos/${id}/estado`, { estado });
  }

  eliminar(id: string): Observable<Pedido> {
    return this.api.delete<Pedido>(`/pedidos/${id}`);
  }
}
