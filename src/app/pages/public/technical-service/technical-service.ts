import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { RevealDirective } from '../../../core/reveal.directive';
import { SolicitudServicio } from '../../../core/models';
import { ServiceRequestService } from '../../../services/service-request.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-technical-service',
  imports: [ReactiveFormsModule, RouterLink, RevealDirective, DatePipe],
  templateUrl: './technical-service.html',
  styleUrl: './technical-service.css',
})
export class TechnicalService {
  private readonly service = inject(ServiceRequestService);
  private readonly fb = inject(FormBuilder);

  readonly enviando = signal(false);
  readonly errorForm = signal('');
  readonly solicitud = signal<SolicitudServicio | null>(null);
  readonly environment = environment;
  readonly phoneLink = `tel:${environment.phone.replace(/[^\d+]/g, '')}`;
  readonly minDate = new Date().toISOString().slice(0, 10);
  readonly whatsapp = `https://wa.me/${environment.whatsapp}?text=${encodeURIComponent(
    'Hola InkPro, necesito servicio técnico a domicilio.',
  )}`;

  readonly fallas = [
    'No enciende',
    'Atasco de papel constante',
    'Impresión con líneas o manchas',
    'No imprime a color',
    'Error en pantalla o luz de advertencia',
    'Problemas de conexión o Wi-Fi',
    'Mantenimiento preventivo',
    'Otra falla',
  ];

  readonly servicios = [
    {
      titulo: 'Diagnóstico a domicilio',
      texto: 'Revisamos el equipo en tu espacio, explicamos la falla y te damos un presupuesto claro.',
      icono: '01',
    },
    {
      titulo: 'Reparación y repuestos',
      texto: 'Cambiamos fusores, rodillos, cabezales y piezas desgastadas con repuestos de calidad.',
      icono: '02',
    },
    {
      titulo: 'Mantenimiento preventivo',
      texto: 'Limpieza profunda, calibración y revisión general para evitar fallas futuras.',
      icono: '03',
    },
    {
      titulo: 'Configuración y redes',
      texto: 'Instalamos drivers, conectamos Wi-Fi, escáner y dejamos todo listo para imprimir.',
      icono: '04',
    },
  ];

  readonly pasos = [
    { titulo: 'Agenda', texto: 'Elige la fecha y cuéntanos la falla.' },
    { titulo: 'Confirmamos', texto: 'Te llamamos para ajustar la visita.' },
    { titulo: 'Reparamos', texto: 'El técnico llega con herramientas y repuestos.' },
    { titulo: 'Probamos', texto: 'Verificamos la impresión contigo antes de irnos.' },
  ];

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    telefono: ['', [Validators.required, Validators.minLength(7)]],
    correo: ['', [Validators.email]],
    direccion: ['', [Validators.required, Validators.minLength(5)]],
    tipoFalla: ['', Validators.required],
    marcaModelo: ['', Validators.required],
    fechaPreferida: ['', Validators.required],
    mensaje: [''],
  });

  enviar(): void {
    this.errorForm.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorForm.set('Completa los campos obligatorios para agendar la visita.');
      return;
    }

    this.enviando.set(true);
    const values = this.form.getRawValue();

    this.service
      .crear({
        nombre: values.nombre,
        telefono: values.telefono,
        correo: values.correo || undefined,
        direccion: values.direccion,
        tipoFalla: values.tipoFalla,
        marcaModelo: values.marcaModelo,
        fechaPreferida: values.fechaPreferida,
        mensaje: values.mensaje,
      })
      .subscribe({
        next: (solicitud) => {
          this.solicitud.set(solicitud);
          this.enviando.set(false);
          Swal.fire({
            icon: 'success',
            title: 'Visita agendada',
            text: 'Un técnico te contactará para confirmar la fecha y la dirección.',
            confirmButtonText: 'Entendido',
          });
        },
        error: (error: Error) => {
          this.errorForm.set(error.message);
          this.enviando.set(false);
        },
      });
  }

  nuevaSolicitud(): void {
    this.solicitud.set(null);
    this.form.reset();
  }

  campoInvalido(
    campo: 'nombre' | 'telefono' | 'correo' | 'direccion' | 'tipoFalla' | 'marcaModelo' | 'fechaPreferida',
  ): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }
}
