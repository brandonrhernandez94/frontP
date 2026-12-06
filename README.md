# InkPro — Impresoras, consumibles, alquiler y servicio técnico

Sitio web completo para un negocio de impresión. Incluye tienda con carrito y checkout,
catálogo de impresoras en alquiler, solicitudes de servicio técnico a domicilio, autenticación
con JWT y un panel administrativo para gestionar todo el negocio.

El proyecto vive en **dos carpetas hermanas**, tal como estaba organizado el trabajo:

```
Desktop/
├── frontP/          → frontend Angular 21 + Three.js
└── backend_v1/      → API REST con Express 5 + MongoDB (Mongoose)
```

> El frontend consume la API en `http://localhost:3000/api` y se sirve en
> `http://localhost:4200`. Ambos valores se pueden cambiar en
> `frontP/src/environments/environment.ts` y `backend_v1/.env`.

---

## 1. Funcionalidades

### Área pública

| Página | Ruta | Qué hace |
| --- | --- | --- |
| Inicio | `/` | Hero 3D con Three.js, áreas del negocio, destacados, testimonios, proceso y CTA de WhatsApp |
| Tienda | `/tienda` | Catálogo con búsqueda, filtros por categoría/marca/disponibilidad, orden y paginación |
| Detalle | `/producto/:id` | Ficha del producto, stock, cantidad, carrito, WhatsApp y relacionados |
| Carrito | `/carrito` | Edición de cantidades, resumen y checkout como invitado o con sesión |
| Alquiler | `/alquiler` | Catálogo de impresoras, planes semanal/mensual y formulario de solicitud |
| Servicio técnico | `/servicio-tecnico` | Servicios, proceso y formulario con fecha de visita |
| Contacto | `/contacto` | Canales directos, formulario que arma el mensaje de WhatsApp, mapa y FAQ |
| Login / Registro | `/login`, `/registro` | Sesión JWT, cuentas demo y validaciones |
| 404 | `/not-found` | Página de error con enlaces de recuperación |

### Panel administrativo

Ruta `/admin` protegida por guard y rol `admin`. Pestañas:

- **Resumen**: ventas, pedidos pendientes, solicitudes abiertas, stock bajo y últimos pedidos.
- **Productos**: crear, editar, destacar y eliminar productos.
- **Alquileres**: CRUD de impresoras en alquiler con precios y características.
- **Solicitudes**: gestión de solicitudes de alquiler y su estado.
- **Servicio técnico**: cambio de estado, revisión y eliminación de solicitudes.
- **Pedidos**: cambio de estado (pendiente → pagado → enviado → entregado / cancelado).
- **Usuarios**: cambio de rol (`cliente` / `admin`) y eliminación de cuentas.

---

## 2. Tecnologías

**Frontend**

- Angular 21 (standalone components, signals, control flow `@if/@for/@switch`).
- Three.js (import dinámico, solo escritorio) para el fondo de tinta/impresora del hero.
- SweetAlert2 para avisos y confirmaciones.
- CSS propio con sistema de diseño CMYK (cian, magenta, amarillo, azul marino).
- Interceptor HTTP para cookies + token Bearer; guards de ruta.
- Formularios reactivos con validaciones y estados de carga/error.

**Backend**

- Node.js + Express 5.
- MongoDB + Mongoose.
- JWT en cookie `httpOnly` y token en el body.
- bcrypt para contraseñas.
- Validaciones centralizadas (`ApiError`, `asyncHandler`, middleware de errores).
- Seed con productos, impresoras, usuarios y solicitudes de ejemplo.

---

## 3. Requisitos

- Node.js 20 o superior (probado con Node 24).
- MongoDB 7/8 en ejecución local (o una URI de MongoDB Atlas).
- npm 10 o superior.

En Windows, MongoDB suele instalarse como servicio:

```powershell
Get-Service MongoDB
Start-Service MongoDB   # si está detenido
```

También puedes iniciarlo manualmente:

```powershell
& "C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe" --dbpath "C:\data\db"
```

---

## 4. Puesta en marcha

### 4.1 Backend

```bash
cd backend_v1
npm install
```

Copia el archivo de ejemplo y ajusta los valores:

```bash
cp .env-example .env
```

`.env` mínimo:

```env
NODE_ENV=development
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/inkpro
JWT_SECRET=un-secreto-largo-y-aleatorio
JWT_EXPIRES=7d
FRONTEND_URL=http://localhost:4200
```

Carga los datos de ejemplo:

```bash
npm run seed
```

Inicia la API:

```bash
npm start        # producción local
npm run dev      # con --watch
```

Comprueba que responde:

```bash
curl http://localhost:3000/api/health
```

### 4.2 Frontend

En otra terminal:

```bash
cd frontP
npm install
npm start
```

Abre `http://localhost:4200`.

> El build de producción se genera con `npm run build` y queda en `dist/inkproFront/browser/`.

---

## 5. Cuentas demo (creadas por el seed)

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | `admin@inkpro.com` | `Admin123!` |
| Cliente | `cliente@inkpro.com` | `Cliente123!` |

El login también tiene botones para rellenar estas credenciales automáticamente.

Para volver a dejar la base como nueva:

```bash
cd backend_v1
npm run seed
```

> El seed **borra** las colecciones del negocio antes de insertar. No lo ejecutes sobre datos
> reales sin respaldo.

---

## 6. Variables de configuración del frontend

Archivo: `frontP/src/environments/environment.ts`

```ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api',
  brand: 'InkPro',
  currency: 'USD',
  whatsapp: '573233089750', // sin + ni espacios
  phone: '+57 3233089750',
  email: 'brandonpriest07@gmail.com',
  address: 'Reserva Del Portal\nCra. 11 #67, Bogotá',
  schedule: 'Lun a vie · 8:00 a 18:00 / Sáb · 9:00 a 13:00',
};
```

Cambia el número de WhatsApp y los datos de contacto antes de publicar.

---

## 7. API principal

Prefijo: `/api` (también se monta en la raíz por compatibilidad con la versión anterior).

Método | Ruta | Acceso | Descripción
--- | --- | --- | ---
GET | `/health` | público | Estado de la API
GET | `/productos` | público | Lista con `categoria`, `marca`, `q`, `disponible`, `destacado`, `sort`, `page`, `limit`
GET | `/productos/meta` | público | Categorías y marcas para filtros
GET | `/productos/:id` | público | Detalle
POST/PATCH/DELETE | `/productos` · `/productos/:id` | admin | CRUD
GET | `/alquileres` | público | Catálogo de alquiler (`marca`, `q`, `disponibles`)
POST | `/alquileres/solicitudes` | público | Solicitud de alquiler
GET/PATCH/DELETE | `/alquileres/solicitudes` · `/:id` | admin | Gestión
POST | `/servicio-tecnico` | público | Solicitud de visita técnica
GET/PATCH/DELETE | `/servicio-tecnico` · `/:id` | admin | Gestión
POST | `/pedidos` | público/opcional | Crear pedido (invitado o cliente)
GET | `/pedidos/mios` | cliente | Pedidos propios
GET | `/pedidos` | admin | Todos los pedidos
PATCH | `/pedidos/:id/estado` | admin | Cambiar estado y ajustar stock
POST | `/usuarios/registro` · `/login` · `/logout` | público | Sesión JWT
GET/PATCH | `/usuarios/perfil` | autenticado | Perfil propio
GET | `/usuarios` | admin | Listar usuarios
PATCH/DELETE | `/usuarios/:id/rol` · `/usuarios/:id` | admin | Roles y cuentas

Todas las respuestas usan el formato:

```json
{ "ok": true, "msg": "Mensaje", "data": {}, "meta": { "total": 0 } }
```

---

## 8. Estructura del frontend

```
frontP/
├── public/
│   ├── favicon.svg
│   └── assets/img/
│       ├── brand/logo.svg
│       ├── productos/        # 17 imágenes de catálogo
│       ├── servicio/         # imágenes de soporte técnico
│       └── placeholder.svg
├── src/
│   ├── environments/environment.ts
│   ├── styles.css            # sistema de diseño global CMYK
│   └── app/
│       ├── app.config.ts     # HttpClient + interceptor + router
│       ├── app.routes.ts
│       ├── components/       # header, footer, product-card, ink-background
│       ├── core/             # modelos, ApiService, interceptor, directiva reveal
│       ├── guards/admin-guard.ts
│       ├── services/         # auth, cart, product, rental, service, order, user
│       └── pages/
│           ├── public/       # home, products, product-detail, cart, rentals,
│           │                 # technical-service, contact, login, register, not-found
│           └── private/dashboard/
└── angular.json
```

### Capas del frontend

- `ApiService`: URL base, conversión de respuestas, errores claros y contador global de carga.
- `AuthService`: sesión persistida, rol, login/registro/logout y refresco de perfil.
- `CartService`: carrito en `localStorage` con signals y control de stock.
- `RevealDirective`: animación al entrar en el viewport (respeta `prefers-reduced-motion`).
- `InkBackground`: escena Three.js con impresora estilizada, gotas CMYK y partículas.
  En móvil o con movimiento reducido se reemplaza por un fondo CSS y **no se descarga Three.js**.

---

## 9. Estructura del backend

```
backend_v1/
├── app.js
├── package.json
├── .env-example
└── src/
    ├── config/        # entorno y conexión a MongoDB
    ├── controllers/   # productos, alquileres, servicio, usuarios, pedidos
    ├── middlewares/   # auth, errores, 404
    ├── models/        # Product, RentalPrinter, RentalRequest,
    │                  # ServiceRequest, User, Order
    ├── routes/        # routers por dominio + índice /api
    ├── seeders/       # data.js + seed.js
    └── utils/         # ApiError, asyncHandler, validadores
```

Detalles de negocio:

- Los pedidos descuentan stock de forma atómica y restauran unidades si algo falla.
- Cancelar un pedido devuelve el stock al catálogo.
- Los invitados pueden comprar; si hay sesión, el pedido queda asociado al usuario.
- Los formularios públicos de alquiler y servicio no requieren cuenta.

---

## 10. Diseño y responsive

- Paleta azul marino + cian + magenta + amarillo (guiño CMYK), fondos claros.
- Tipografías Inter / Space Grotesk.
- Animaciones de aparición al hacer scroll, hover en tarjetas y transiciones de vista.
- Header sticky con menú móvil, carrito con contador y menú de cuenta.
- Botón flotante de WhatsApp en todas las páginas.
- Breakpoints principales: 1060 px, 940 px, 900 px, 620 px y 520 px.
- El hero 3D se desactiva en pantallas ≤ 820 px y con `prefers-reduced-motion`.

---

## 11. Imágenes

Las fotografías de demostración se obtuvieron de bancos de imágenes de uso libre
(**Unsplash** y **Pexels**) y se guardaron localmente en `public/assets/img` para evitar
dependencias externas.

- Licencias: [Unsplash License](https://unsplash.com/license) · [Pexels License](https://www.pexels.com/license/)
- Uso recomendado: reemplazarlas por fotografías propias de los productos reales antes de
  publicar. Solo hay que mantener los nombres de archivo o actualizar el campo `imagen` en el
  seed/panel admin.
- Todas las imágenes tienen `alt` descriptivo y `loading="lazy"` salvo las del hero.

Créditos y notas adicionales: [`CREDITOS.md`](./CREDITOS.md).

---

## 12. Scripts útiles

### Frontend

```bash
npm start        # servidor de desarrollo (4200)
npm run build    # build de producción
npm run watch    # build en modo watch
```

### Backend

```bash
npm start        # API en 3000
npm run dev      # API con recarga automática
npm run seed     # datos de ejemplo
```

---

## 13. Solución de problemas

**“No pudimos conectar con el servidor”**

- Verifica que el backend esté corriendo en `http://localhost:3000`.
- Revisa `environment.ts` y `FRONTEND_URL` en `.env`.
- Si cambiaste el puerto del frontend, actualiza CORS en el backend.

**Error de autenticación en el panel**

- Vuelve a iniciar sesión; el token dura 7 días.
- Confirma que el usuario tenga rol `admin` (desde el seed o la base de datos).

**MongoDB no conecta**

- Comprueba el servicio (`Get-Service MongoDB`).
- Verifica `MONGO_URI` y que la base `inkpro` exista tras ejecutar el seed.

**El fondo 3D no aparece**

- Es intencional en móvil y con movimiento reducido. En escritorio revisa la consola por si
  el navegador bloquea WebGL.

**Estilos o rutas antiguas**

- El proyecto anterior de mascotas fue reemplazado. Las rutas viejas (`/products`, `/cart`,
  `/dashboard`, etc.) redirigen a las nuevas.
