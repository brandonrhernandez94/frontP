import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RevealDirective } from '../../../core/reveal.directive';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, RouterLink, RevealDirective],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class Contact {
  private readonly fb = inject(FormBuilder);

  readonly environment = environment;
  readonly enviado = signal(false);
  readonly error = signal('');
  readonly asuntos = [
    'Comprar una impresora',
    'Consumibles y tintas',
    'Alquiler de equipos',
    'Servicio técnico',
    'Estado de un pedido',
    'Otro',
  ];

  readonly faqs = [
    {
      pregunta: '¿Hacen envíos a todo el país?',
      respuesta:
        'Sí. Entregamos en Bogotá y municipios cercanos en 24–48 horas; al resto de Colombia por transportadora en 2–5 días hábiles. Envío gratis en compras desde $150.',
    },
    {
      pregunta: '¿Los productos tienen garantía?',
      respuesta:
        'Todos los equipos y consumibles originales cuentan con garantía del fabricante. Si algo falla, te acompañamos en el trámite y, si aplica, gestionamos el cambio.',
    },
    {
      pregunta: '¿Cómo funciona el alquiler?',
      respuesta:
        'Eliges el equipo y el plan semanal o mensual. Incluye entrega, instalación, mantenimiento y soporte. Al finalizar el período acordado, recogemos el equipo sin costos ocultos.',
    },
    {
      pregunta: '¿La visita técnica tiene costo?',
      respuesta:
        'La visita de diagnóstico tiene un valor fijo que se descuenta del total si apruebas la reparación. Antes de intervenir, te damos un presupuesto claro.',
    },
  ];

  readonly whatsappLink = `https://wa.me/${environment.whatsapp}?text=${encodeURIComponent(
    'Hola InkPro, quiero recibir asesoría.',
  )}`;

  /** Enlaces tel: sin espacios ni guiones para que funcionen en móviles. */
  readonly phoneLink = `tel:${environment.phone.replace(/[^\d+]/g, '')}`;
  readonly emailLink = `mailto:${environment.email}`;

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    correo: ['', [Validators.required, Validators.email]],
    asunto: [this.asuntos[0], Validators.required],
    mensaje: ['', [Validators.required, Validators.minLength(10)]],
  });

  enviar(): void {
    this.error.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Completa nombre, correo y mensaje para continuar.');
      return;
    }

    const values = this.form.getRawValue();
    const texto = [
      `Hola InkPro, soy ${values.nombre}.`,
      `Asunto: ${values.asunto}.`,
      `Correo: ${values.correo}.`,
      '',
      values.mensaje,
    ].join('\n');

    window.open(
      `https://wa.me/${environment.whatsapp}?text=${encodeURIComponent(texto)}`,
      '_blank',
      'noopener',
    );
    this.enviado.set(true);
  }

  campoInvalido(campo: 'nombre' | 'correo' | 'mensaje'): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  reiniciar(): void {
    this.form.reset({ asunto: this.asuntos[0] });
    this.enviado.set(false);
  }
}
