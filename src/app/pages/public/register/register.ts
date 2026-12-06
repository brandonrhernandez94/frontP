import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrls: ['../login/login.css', './register.css'],
})
export class Register implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    correo: ['', [Validators.required, Validators.email]],
    telefono: [''],
    contrasena: ['', [Validators.required, Validators.minLength(8)]],
    confirmar: ['', [Validators.required, Validators.minLength(8)]],
  });

  ngOnInit(): void {
    if (this.auth.isLogged()) {
      this.router.navigateByUrl('/');
    }
  }

  registrar(): void {
    this.error.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Revisa los campos marcados para crear tu cuenta.');
      return;
    }

    const values = this.form.getRawValue();
    if (values.contrasena !== values.confirmar) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }

    this.loading.set(true);

    this.auth
      .registro({
        nombre: values.nombre,
        correo: values.correo,
        contrasena: values.contrasena,
        telefono: values.telefono || undefined,
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          Swal.fire({
            icon: 'success',
            title: '¡Cuenta creada!',
            text: 'Ya puedes comprar, alquilar y agendar servicio técnico.',
            confirmButtonText: 'Empezar',
          });
          this.router.navigateByUrl('/');
        },
        error: (error: Error) => {
          this.error.set(error.message);
          this.loading.set(false);
        },
      });
  }
}
