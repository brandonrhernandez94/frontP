import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
})
export class Footer {
  readonly brand = environment.brand;
  readonly year = new Date().getFullYear();
  readonly phone = environment.phone;
  readonly phoneLink = `tel:${environment.phone.replace(/[^\d+]/g, '')}`;
  readonly email = environment.email;
  readonly address = environment.address;
  readonly schedule = environment.schedule;
  readonly whatsappUrl = `https://wa.me/${environment.whatsapp}?text=${encodeURIComponent(
    'Hola InkPro, quiero recibir asesoría sobre impresoras y consumibles.',
  )}`;
}
