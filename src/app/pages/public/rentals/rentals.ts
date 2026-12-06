import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import Swal from 'sweetalert2';
import { RevealDirective } from '../../../core/reveal.directive';
import {
  DURACIONES_ALQUILER,
  ImpresoraAlquiler,
  SolicitudAlquiler,
} from '../../../core/models';
import { RentalService } from '../../../services/rental.service';
import { environment } from '../../../../environments/environment';

type Plan = 'semanal' | 'mensual';

@Component({
  selector: 'app-rentals',
  imports: [ReactiveFormsModule, CurrencyPipe, RevealDirective],
  templateUrl: './rentals.html',
  styleUrl: './rentals.css',
})
export class Rentals implements OnInit {
  private readonly rentalService = inject(RentalService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);

  readonly impresoras = signal<ImpresoraAlquiler[]>([]);
  readonly plan = signal<Plan>('mensual');
  readonly loading = signal(true);
  readonly error = signal('');
  readonly enviando = signal(false);
  readonly errorForm = signal('');
  readonly solicitud = signal<SolicitudAlquiler | null>(null);
  readonly duraciones = DURACIONES_ALQUILER;
  readonly currency = environment.currency;
  readonly whatsapp = `https://wa.me/${environment.whatsapp}?text=${encodeURIComponent(
    'Hola InkPro, quiero asesoría sobre el alquiler de impresoras.',
  )}`;

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    correo: ['', [Validators.required, Validators.email]],
    telefono: ['', [Validators.required, Validators.minLength(7)]],
    impresora: ['', Validators.required],
    plan: this.fb.nonNullable.control<Plan>('mensual'),
    duracion: ['1 mes', Validators.required],
    mensaje: [''],
  });

  ngOnInit(): void {
    this.cargarImpresoras();
  }

  cambiarPlan(plan: Plan): void {
    this.plan.set(plan);
    this.form.controls.plan.setValue(plan);
  }

  seleccionar(impresora: ImpresoraAlquiler): void {
    this.form.patchValue({
      impresora: impresora._id,
      plan: this.plan(),
      duracion: this.plan() === 'mensual' ? '1 mes' : '1 semana',
    });
    this.solicitud.set(null);
    document.getElementById('solicitud')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  enviar(): void {
    this.errorForm.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorForm.set('Completa los campos obligatorios para enviar la solicitud.');
      return;
    }

    this.enviando.set(true);
    const values = this.form.getRawValue();

    this.rentalService
      .crearSolicitud({
        nombre: values.nombre,
        correo: values.correo,
        telefono: values.telefono,
        impresora: values.impresora,
        plan: values.plan,
        duracion: values.duracion,
        mensaje: values.mensaje,
      })
      .subscribe({
        next: (solicitud) => {
          this.solicitud.set(solicitud);
          this.enviando.set(false);
          this.form.reset({ plan: this.plan(), duracion: '1 mes' });
          Swal.fire({
            icon: 'success',
            title: 'Solicitud enviada',
            text: 'Te contactaremos para confirmar disponibilidad y condiciones del alquiler.',
            confirmButtonText: 'Perfecto',
          });
        },
        error: (error: Error) => {
          this.errorForm.set(error.message);
          this.enviando.set(false);
        },
      });
  }

  reintentar(): void {
    this.cargarImpresoras();
  }

  onImageError(event: Event): void {
    (event.target as HTMLImageElement).src = 'assets/img/placeholder.svg';
  }

  private cargarImpresoras(): void {
    this.loading.set(true);
    this.error.set('');

    this.rentalService.getImpresoras().subscribe({
      next: (impresoras) => {
        this.impresoras.set(impresoras);
        this.loading.set(false);

        // Preselección desde /alquiler?impresora=ID (enlace desde el inicio).
        const preseleccion = this.route.snapshot.queryParamMap.get('impresora');
        if (preseleccion) {
          const impresora = impresoras.find((item) => item._id === preseleccion);
          if (impresora) this.seleccionar(impresora);
        }
      },
      error: (error: Error) => {
        this.error.set(error.message);
        this.loading.set(false);
      },
    });
  }
}
