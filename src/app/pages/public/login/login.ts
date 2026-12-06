import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    contrasena: ['', [Validators.required, Validators.minLength(8)]],
  });

  ngOnInit(): void {
    if (this.auth.isLogged()) {
      this.router.navigateByUrl('/');
    }
  }

  usarDemo(tipo: 'admin' | 'cliente'): void {
    this.form.setValue({
      correo: tipo === 'admin' ? 'admin@inkpro.com' : 'cliente@inkpro.com',
      contrasena: tipo === 'admin' ? 'Admin123!' : 'Cliente123!',
    });
  }

  iniciarSesion(): void {
    this.error.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Escribe tu correo y contraseña para continuar.');
      return;
    }

    this.loading.set(true);
    const { correo, contrasena } = this.form.getRawValue();

    this.auth.login(correo, contrasena).subscribe({
      next: (session) => {
        this.loading.set(false);
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: `Bienvenido, ${session.usuario.nombre.split(' ')[0]}`,
          showConfirmButton: false,
          timer: 1800,
          timerProgressBar: true,
        });

        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const destino = returnUrl || (session.usuario.rol === 'admin' ? '/admin' : '/');
        this.router.navigateByUrl(destino);
      },
      error: (error: Error) => {
        this.error.set(error.message);
        this.loading.set(false);
      },
    });
  }
}
