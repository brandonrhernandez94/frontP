import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductCard } from '../../../components/product-card/product-card';
import { RevealDirective } from '../../../core/reveal.directive';
import { Producto } from '../../../core/models';
import { ProductService } from '../../../services/product.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-home',
  imports: [RouterLink, ProductCard, RevealDirective],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  private readonly productService = inject(ProductService);

  readonly productos = signal<Producto[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly testimonios = [
    {
      nombre: 'Laura Patiño',
      cargo: 'Diseñadora freelance',
      inicial: 'LP',
      texto:
        'Compré mi impresora y el kit de tintas en la misma semana. Llegó todo impecable y me ayudaron a configurarla por WhatsApp.',
    },
    {
      nombre: 'Andrés Cárdenas',
      cargo: 'Gerente de operaciones',
      inicial: 'AC',
      texto:
        'Alquilamos tres equipos para la oficina. El mantenimiento incluido nos ahorró dolores de cabeza y el soporte responde rápido.',
    },
    {
      nombre: 'Camila Rojas',
      cargo: 'Estudiante de arquitectura',
      inicial: 'CR',
      texto:
        'El técnico llegó al día siguiente por un atasco que yo no podía resolver. Explicó todo con paciencia y dejó la impresora como nueva.',
    },
  ];

  readonly pasos = [
    {
      numero: '01',
      titulo: 'Elige lo que necesitas',
      texto: 'Compra en la tienda, arma tu carrito o cuéntanos qué equipo buscas.',
    },
    {
      numero: '02',
      titulo: 'Confirmamos contigo',
      texto: 'Validamos stock, dirección y la mejor opción de entrega o visita técnica.',
    },
    {
      numero: '03',
      titulo: 'Imprime sin preocuparte',
      texto: 'Recibes tu pedido, equipo en alquiler o soporte en la comodidad de tu espacio.',
    },
  ];

  readonly phone = environment.phone;
  readonly phoneLink = `tel:${environment.phone.replace(/[^\d+]/g, '')}`;
  readonly email = environment.email;
  readonly whatsappUrl = `https://wa.me/${environment.whatsapp}?text=${encodeURIComponent(
    'Hola InkPro, quiero asesoría para elegir una impresora.',
  )}`;

  ngOnInit(): void {
    this.loadFeatured();
  }

  private loadFeatured(): void {
    this.loading.set(true);
    this.error.set('');

    this.productService.getProductos({ destacado: true, limit: 8 }).subscribe({
      next: (productos) => {
        if (productos.length > 0) {
          this.productos.set(productos);
          this.loading.set(false);
          return;
        }

        // Si no hay destacados, muestra los más recientes.
        this.productService.getProductos({ limit: 4 }).subscribe({
          next: (todos) => {
            this.productos.set(todos);
            this.loading.set(false);
          },
          error: (error: Error) => {
            this.error.set(error.message);
            this.loading.set(false);
          },
        });
      },
      error: (error: Error) => {
        this.error.set(error.message);
        this.loading.set(false);
      },
    });
  }
}
