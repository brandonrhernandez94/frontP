import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import type * as ThreeTypes from 'three';

type ThreeModule = typeof import('three');

interface PrintedSheet {
  mesh: ThreeTypes.Mesh;
  material: ThreeTypes.MeshStandardMaterial;
  offset: number;
  duration: number;
  sway: number;
}

/**
 * Fondo 3D de página completa: una impresora estilizada que va expulsando
 * hojas impresas de forma continua. El lienzo es fijo (cubre todo el viewport)
 * y queda por debajo del contenido, por lo que acompaña al usuario al hacer
 * scroll en toda la página.
 *
 * Three.js se carga de forma dinámica y el render se pausa cuando la pestaña
 * no está visible. Con "reducir movimiento" se muestra un fallback estático.
 */
@Component({
  selector: 'app-ink-background',
  template: `
    <div class="ink-bg" [class.ink-bg--static]="staticMode()" aria-hidden="true">
      <canvas #canvas class="ink-bg__canvas"></canvas>

      <div class="ink-bg__fallback">
        <span class="blob blob--cyan"></span>
        <span class="blob blob--magenta"></span>
        <span class="blob blob--yellow"></span>

        <svg class="ink-bg__printer" viewBox="0 0 360 280" role="presentation">
          <ellipse cx="180" cy="252" rx="142" ry="18" fill="rgba(6, 21, 43, 0.16)" />
          <rect x="58" y="96" width="244" height="132" rx="20" fill="#123563" />
          <rect x="76" y="62" width="208" height="52" rx="14" fill="#07162b" />
          <rect x="92" y="124" width="176" height="62" rx="8" fill="#e8f2fb" opacity="0.94" />
          <rect x="92" y="124" width="176" height="7" fill="#00e5ff" />
          <rect x="88" y="200" width="184" height="20" rx="7" fill="#07162b" />
          <rect x="116" y="207" width="128" height="6" rx="3" fill="#00e5ff" opacity="0.7" />
          <rect x="108" y="146" width="112" height="7" rx="3.5" fill="#c3d5e6" />
          <rect x="108" y="161" width="82" height="7" rx="3.5" fill="#dce7f2" />
          <circle cx="282" cy="216" r="5" fill="#00e5ff" />
          <circle cx="298" cy="216" r="5" fill="#e6007e" />
          <circle cx="314" cy="216" r="5" fill="#ffd23f" />
          <g fill="#ffffff" stroke="#00bfd1" stroke-width="2.5" opacity="0.92">
            <rect x="130" y="10" width="86" height="62" rx="5" transform="rotate(-9 173 41)" />
            <rect x="196" y="4" width="78" height="56" rx="5" transform="rotate(7 235 32)" />
          </g>
        </svg>
      </div>
    </div>
  `,
  styleUrl: './ink-background.css',
})
export class InkBackground implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true })
  private canvasRef!: ElementRef<HTMLCanvasElement>;

  private readonly zone = inject(NgZone);

  readonly staticMode = signal(false);

  private renderer?: ThreeTypes.WebGLRenderer;
  private scene?: ThreeTypes.Scene;
  private camera?: ThreeTypes.PerspectiveCamera;
  private group?: ThreeTypes.Group;
  private sheets: PrintedSheet[] = [];
  private droplets: ThreeTypes.Mesh[] = [];
  private particles?: ThreeTypes.Points;
  private rings: ThreeTypes.Mesh[] = [];
  private frameId = 0;
  private destroyed = false;
  private visible = true;
  private baseGroupY = 0;
  private baseRotationY = -0.42;
  private mouseX = 0;
  private mouseY = 0;
  private scrollY = 0;

  private readonly onPointerMove = (event: PointerEvent) => {
    this.mouseX = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouseY = (event.clientY / window.innerHeight) * 2 - 1;
  };

  private readonly onScroll = () => {
    this.scrollY = window.scrollY;
  };

  private readonly onVisibilityChange = () => {
    this.visible = !document.hidden;
  };

  private readonly onResize = () => {
    if (!this.renderer || !this.camera) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    if (!width || !height) return;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(width, height, false);
  };

  ngAfterViewInit(): void {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      this.staticMode.set(true);
      return;
    }

    // Ejecuta la inicialización pesada fuera de la zona de Angular.
    this.zone.runOutsideAngular(() => {
      this.init().catch(() => {
        // Si WebGL falla, mostramos el fallback estático.
        this.zone.run(() => this.staticMode.set(true));
      });
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);

    this.disposeObject(this.group);
    this.disposeObject(this.particles);

    for (const droplet of this.droplets) {
      droplet.geometry.dispose();
      (droplet.material as ThreeTypes.Material).dispose();
    }
    this.droplets = [];

    for (const ring of this.rings) {
      ring.geometry.dispose();
      (ring.material as ThreeTypes.Material).dispose();
    }
    this.rings = [];

    this.renderer?.dispose();
  }

  private async init(): Promise<void> {
    const canvas = this.canvasRef.nativeElement;

    // Import dinámico: el bundle de Three.js se descarga aparte.
    const THREE = await import('three');
    if (this.destroyed) return;

    const isMobile = window.innerWidth < 720;
    const width = window.innerWidth;
    const height = window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 120);
    camera.position.set(0, 0.8, isMobile ? 16 : 12);
    camera.lookAt(0, -0.3, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !isMobile,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    // ---------- Iluminación ----------
    scene.add(new THREE.AmbientLight(0xdff2ff, 1.55));

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
    keyLight.position.set(6, 10, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7fe9f4, 1.5);
    rimLight.position.set(-8, 5, -6);
    scene.add(rimLight);

    const cyanLight = new THREE.PointLight(0x00e5ff, 70, 30);
    cyanLight.position.set(-6, 2, 6);
    scene.add(cyanLight);

    const magentaLight = new THREE.PointLight(0xff2d9a, 52, 26);
    magentaLight.position.set(7, -2, 4);
    scene.add(magentaLight);

    // ---------- Grupo principal ----------
    const group = new THREE.Group();
    this.baseGroupY = isMobile ? -2.55 : -2.85;
    group.position.set(isMobile ? 0 : 2.05, this.baseGroupY, 0);
    group.rotation.y = this.baseRotationY;
    group.scale.setScalar(isMobile ? 0.74 : 1);
    scene.add(group);

    // Halo suave detrás de la impresora.
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 8.5),
      new THREE.MeshBasicMaterial({
        map: this.createGlowTexture(THREE),
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    glow.position.set(0, 0.35, -2.6);
    group.add(glow);

    // Sombra de contacto.
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 5.2),
      new THREE.MeshBasicMaterial({
        map: this.createShadowTexture(THREE),
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, -1.18, 0.5);
    group.add(shadow);

    // ---------- Materiales ----------
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x123563,
      metalness: 0.58,
      roughness: 0.32,
    });
    const darkMaterial = new THREE.MeshStandardMaterial({
      color: 0x07162b,
      metalness: 0.5,
      roughness: 0.4,
    });
    const lightMaterial = new THREE.MeshStandardMaterial({
      color: 0xe8f2fb,
      metalness: 0.18,
      roughness: 0.48,
    });
    const steelMaterial = new THREE.MeshStandardMaterial({
      color: 0x9fb9d4,
      metalness: 0.7,
      roughness: 0.28,
    });
    const edgeMaterial = new THREE.LineBasicMaterial({
      color: 0x4bd8e8,
      transparent: true,
      opacity: 0.28,
    });

    // ---------- Impresora ----------
    const printer = new THREE.Group();
    group.add(printer);

    const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.9, 2.9), bodyMaterial);
    body.position.y = 0.05;
    printer.add(body);
    printer.add(new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), edgeMaterial));

    const lid = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.46, 2.68), darkMaterial);
    lid.position.y = 1.22;
    printer.add(lid);
    printer.add(new THREE.LineSegments(new THREE.EdgesGeometry(lid.geometry), edgeMaterial));

    const lidTop = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.08, 2.2), lightMaterial);
    lidTop.position.set(0, 1.48, -0.05);
    printer.add(lidTop);

    // Panel frontal
    const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 0.14), darkMaterial);
    frontPanel.position.set(0, -0.05, 1.46);
    printer.add(frontPanel);

    // Ranura de salida de papel
    const slot = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.2, 0.24), darkMaterial);
    slot.position.set(0, 0.6, 1.5);
    printer.add(slot);

    const slotGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.65, 0.075),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.9,
      }),
    );
    slotGlow.position.set(0, 0.6, 1.625);
    printer.add(slotGlow);

    // Bandeja de entrada con pila de papel
    const tray = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.18, 1.45), bodyMaterial);
    tray.position.set(0, -0.92, 1.62);
    printer.add(tray);

    for (let index = 0; index < 7; index += 1) {
      const stack = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.028, 1.12), lightMaterial);
      stack.position.set(0, -0.82 + index * 0.032, 1.66);
      stack.rotation.y = (index % 2 === 0 ? 1 : -1) * 0.012;
      printer.add(stack);
    }

    // Patas
    const footGeometry = new THREE.CylinderGeometry(0.16, 0.19, 0.18, 16);
    const footPositions: Array<[number, number]> = [
      [-1.72, 1.12],
      [1.72, 1.12],
      [-1.72, -1.12],
      [1.72, -1.12],
    ];
    for (const [x, z] of footPositions) {
      const foot = new THREE.Mesh(footGeometry, darkMaterial);
      foot.position.set(x, -0.94, z);
      printer.add(foot);
    }

    // Panel de control
    const controlPanel = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.62), darkMaterial);
    controlPanel.position.set(1.25, 1.02, 1.05);
    controlPanel.rotation.x = -0.12;
    printer.add(controlPanel);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.42),
      new THREE.MeshBasicMaterial({
        map: this.createScreenTexture(THREE),
        transparent: true,
        opacity: 0.95,
      }),
    );
    screen.position.set(1.25, 1.095, 1.37);
    screen.rotation.x = -0.12;
    printer.add(screen);

    // Botones CMYK
    const cmyk = [0x00e5ff, 0xff2d9a, 0xffd23f, 0xffffff];
    cmyk.forEach((color, index) => {
      const button = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.06, 20),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.7,
          metalness: 0.25,
          roughness: 0.3,
        }),
      );
      button.position.set(0.72 + index * 0.2, 0.88, 1.54);
      printer.add(button);
    });

    // Logotipo frontal
    const badge = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 0.44),
      new THREE.MeshBasicMaterial({
        map: this.createBadgeTexture(THREE),
        transparent: true,
        opacity: 0.92,
      }),
    );
    badge.position.set(-0.95, 0.24, 1.536);
    printer.add(badge);

    // Rejillas laterales
    for (let index = 0; index < 5; index += 1) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 1.6), steelMaterial);
      vent.position.set(-2.11, 0.55 - index * 0.16, 0);
      printer.add(vent);
    }

    // ---------- Anillos decorativos ----------
    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.025, 10, 140),
      new THREE.MeshBasicMaterial({ color: 0x00d7e8, transparent: true, opacity: 0.32 }),
    );
    ringA.position.set(0, 0.4, -1.6);
    ringA.rotation.x = 1.18;
    group.add(ringA);
    this.rings.push(ringA);

    const ringB = new THREE.Mesh(
      new THREE.TorusGeometry(5.05, 0.014, 8, 140),
      new THREE.MeshBasicMaterial({ color: 0xff2d9a, transparent: true, opacity: 0.26 }),
    );
    ringB.position.set(0, 0.1, -1.9);
    ringB.rotation.x = 1.32;
    ringB.rotation.z = 0.4;
    group.add(ringB);
    this.rings.push(ringB);

    // ---------- Hojas impresas ----------
    const pageTextures = [
      this.createPageTexture(THREE, 0),
      this.createPageTexture(THREE, 1),
      this.createPageTexture(THREE, 2),
    ];
    const sheetCount = isMobile ? 4 : 6;

    for (let index = 0; index < sheetCount; index += 1) {
      const geometry = new THREE.PlaneGeometry(2.25, 2.95, 10, 14);
      const material = new THREE.MeshStandardMaterial({
        map: pageTextures[index % pageTextures.length],
        color: 0xffffff,
        roughness: 0.82,
        metalness: 0.02,
        side: THREE.FrontSide,
        transparent: true,
        opacity: 0,
        emissive: 0x9fd8ff,
        emissiveIntensity: 0.06,
      });

      const sheet = new THREE.Mesh(geometry, material);
      sheet.frustumCulled = false;
      sheet.rotation.x = -Math.PI / 2;
      sheet.position.set(0, 0.62, 1.15);
      group.add(sheet);

      this.sheets.push({
        mesh: sheet,
        material,
        offset: index / sheetCount,
        duration: 6.4 + (index % 3) * 0.55,
        sway: index * 1.7,
      });
    }

    // ---------- Gotas de tinta flotantes ----------
    const dropletColors = [0x00e5ff, 0xff2d9a, 0xffd23f, 0xffffff];
    const dropletCount = isMobile ? 12 : 20;

    for (let index = 0; index < dropletCount; index += 1) {
      const radius = 0.06 + Math.random() * 0.13;
      const color = dropletColors[index % dropletColors.length];
      const droplet = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 14, 14),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.35,
          metalness: 0.35,
          roughness: 0.2,
        }),
      );

      const angle = (index / dropletCount) * Math.PI * 2;
      const distance = 3.2 + Math.random() * 2.2;
      droplet.position.set(
        Math.cos(angle) * distance,
        -1.4 + Math.random() * 4.6,
        Math.sin(angle) * distance * 0.42,
      );
      droplet.userData['baseY'] = droplet.position.y;
      droplet.userData['speed'] = 0.5 + Math.random() * 0.9;
      droplet.userData['phase'] = Math.random() * Math.PI * 2;
      this.droplets.push(droplet);
      group.add(droplet);
    }

    // ---------- Partículas de fondo ----------
    const particleCount = isMobile ? 90 : 210;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const palette = [
      new THREE.Color(0x00e5ff),
      new THREE.Color(0xff2d9a),
      new THREE.Color(0xffd23f),
      new THREE.Color(0xffffff),
    ];

    for (let index = 0; index < particleCount; index += 1) {
      positions[index * 3] = (Math.random() - 0.5) * 20;
      positions[index * 3 + 1] = (Math.random() - 0.5) * 13;
      positions[index * 3 + 2] = -5 + Math.random() * 9;

      const color = palette[index % palette.length];
      colors[index * 3] = color.r;
      colors[index * 3 + 1] = color.g;
      colors[index * 3 + 2] = color.b;
    }

    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particles = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({
        size: isMobile ? 0.06 : 0.05,
        vertexColors: true,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        sizeAttenuation: true,
      }),
    );
    scene.add(particles);

    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.group = group;
    this.particles = particles;

    // ---------- Animación ----------
    const clock = new THREE.Clock();

    const animate = () => {
      this.frameId = requestAnimationFrame(animate);
      if (!this.visible) return;

      const elapsed = clock.getElapsedTime();
      const scrollShift = Math.min(this.scrollY / Math.max(window.innerHeight, 1), 4);

      group.position.y = this.baseGroupY + Math.sin(elapsed * 0.65) * 0.09 + scrollShift * 0.16;
      group.rotation.y = this.baseRotationY + Math.sin(elapsed * 0.24) * 0.05 + this.mouseX * 0.13;
      group.rotation.x = this.mouseY * 0.045;

      ringA.rotation.z = elapsed * 0.07;
      ringB.rotation.z = 0.4 - elapsed * 0.05;

      slotGlow.material.opacity = 0.55 + Math.sin(elapsed * 2.4) * 0.25;

      this.updateSheets(elapsed);

      this.droplets.forEach((droplet, index) => {
        const baseY = droplet.userData['baseY'] as number;
        const speed = droplet.userData['speed'] as number;
        const phase = droplet.userData['phase'] as number;
        droplet.position.y = baseY + Math.sin(elapsed * speed + phase + index) * 0.42;
        droplet.rotation.x = elapsed * 0.18;
        droplet.rotation.y = elapsed * 0.26;
      });

      particles.rotation.y = elapsed * 0.02;

      renderer.render(scene, camera);
    };

    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    animate();
  }

  /** Hace que cada hoja salga de la ranura, se eleve y se desvanezca. */
  private updateSheets(elapsed: number): void {
    for (const sheet of this.sheets) {
      const progress = (elapsed / sheet.duration + sheet.offset) % 1;
      const mesh = sheet.mesh;

      const emerge = Math.min(progress / 0.3, 1);
      const easedEmerge = emerge * emerge * (3 - 2 * emerge);
      const flight = Math.max(0, (progress - 0.3) / 0.7);

      mesh.position.set(0, 0.62, 1.1 + easedEmerge * 1.65);
      mesh.rotation.set(-Math.PI / 2, 0, 0);

      if (flight > 0) {
        const f = flight;
        mesh.position.y += f * f * 8.8;
        mesh.position.x += Math.sin(f * Math.PI * 1.25 + sheet.sway) * 1.7;
        mesh.position.z += f * 1.9;
        mesh.rotation.x = -Math.PI / 2 + f * 1.18;
        mesh.rotation.z = Math.sin(f * Math.PI * 2 + sheet.sway) * 0.24;
        mesh.rotation.y = Math.sin(f * Math.PI + sheet.sway) * 0.32;
      }

      const fadeIn = Math.min(progress / 0.07, 1);
      const fadeOut = progress > 0.82 ? Math.max(0, 1 - (progress - 0.82) / 0.18) : 1;
      sheet.material.opacity = fadeIn * fadeOut;

      // Ondulación sutil del papel.
      const geometry = mesh.geometry as ThreeTypes.PlaneGeometry;
      const position = geometry.attributes['position'] as ThreeTypes.BufferAttribute;
      for (let index = 0; index < position.count; index += 1) {
        const x = position.getX(index);
        const y = position.getY(index);
        position.setZ(
          index,
          Math.sin(x * 2.3 + elapsed * 1.15 + sheet.sway) * 0.032 +
            Math.cos(y * 1.7 - elapsed * 0.85) * 0.022,
        );
      }
      position.needsUpdate = true;
    }
  }

  private createPageTexture(THREE: ThreeModule, variant: number): ThreeTypes.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 672;
    const context = canvas.getContext('2d');

    if (!context) {
      return new THREE.CanvasTexture(canvas);
    }

    const width = canvas.width;
    const height = canvas.height;
    const headers = ['#0a1f3c', '#102c53', '#06152b'];
    const accents = ['#00bfd1', '#e6007e', '#ffd23f'];
    const titles = ['Reporte de impresión', 'Resumen de tinta', 'Control de calidad'];

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);

    // Cabecera
    context.fillStyle = headers[variant % headers.length];
    context.fillRect(0, 0, width, 92);
    context.fillStyle = accents[variant % accents.length];
    context.fillRect(0, 92, width, 7);

    context.fillStyle = '#ffffff';
    context.font = '700 34px "Space Grotesk", Inter, sans-serif';
    context.fillText('InkPro', 38, 54);

    context.fillStyle = 'rgba(255, 255, 255, 0.62)';
    context.font = '500 13px Inter, sans-serif';
    context.fillText('SOLUCIONES DE IMPRESIÓN', 38, 76);

    // Título
    context.fillStyle = '#172b47';
    context.font = '700 27px "Space Grotesk", Inter, sans-serif';
    context.fillText(titles[variant % titles.length], 38, 152);

    // Líneas de texto
    let y = 190;
    for (let index = 0; index < 8; index += 1) {
      const lineWidth = 180 + Math.random() * 250;
      context.fillStyle = index % 3 === 0 ? '#c3d5e6' : '#dce7f2';
      context.fillRect(38, y, lineWidth, 9);
      y += 22;
    }

    // Bloque gráfico
    const chartX = 38;
    const chartY = 380;
    const chartWidth = width - 76;
    const chartHeight = 140;
    context.fillStyle = '#f4f8fc';
    context.fillRect(chartX, chartY, chartWidth, chartHeight);
    context.strokeStyle = '#dce7f2';
    context.lineWidth = 2;
    context.strokeRect(chartX, chartY, chartWidth, chartHeight);

    const barColors = ['#00e5ff', '#ff2d9a', '#ffd23f', '#0a1f3c'];
    const barWidth = (chartWidth - 56) / 4;
    for (let index = 0; index < 4; index += 1) {
      const barHeight = 40 + Math.random() * 62;
      context.fillStyle = barColors[index];
      context.fillRect(
        chartX + 20 + index * (barWidth + 4),
        chartY + chartHeight - 18 - barHeight,
        barWidth,
        barHeight,
      );
    }

    // Mini tabla
    y = 556;
    for (let index = 0; index < 3; index += 1) {
      context.fillStyle = index === 0 ? '#e3edf7' : '#ffffff';
      context.fillRect(38, y, width - 76, 22);
      context.fillStyle = index === 0 ? '#62758d' : '#93a5b8';
      context.fillRect(48, y + 7, 120, 7);
      context.fillRect(width - 150, y + 7, 96, 7);
      y += 22;
    }

    // Pie de página
    context.fillStyle = '#93a5b8';
    context.font = '500 12px Inter, sans-serif';
    context.fillText('Documento generado automáticamente · InkPro', 38, height - 24);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  private createScreenTexture(THREE: ThreeModule): ThreeTypes.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 232;
    const context = canvas.getContext('2d');

    if (context) {
      context.fillStyle = '#04101f';
      context.fillRect(0, 0, canvas.width, canvas.height);

      context.fillStyle = '#00e5ff';
      context.font = '700 34px "Space Grotesk", Inter, sans-serif';
      context.fillText('LISTO', 30, 58);

      context.fillStyle = 'rgba(255, 255, 255, 0.55)';
      context.font = '500 18px Inter, sans-serif';
      context.fillText('Imprimiendo página 03', 30, 96);

      context.fillStyle = 'rgba(0, 229, 255, 0.22)';
      context.fillRect(30, 128, 452, 18);
      context.fillStyle = '#00e5ff';
      context.fillRect(30, 128, 300, 18);

      context.fillStyle = 'rgba(255, 255, 255, 0.35)';
      context.fillRect(30, 174, 210, 7);
      context.fillRect(30, 192, 150, 7);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private createBadgeTexture(THREE: ThreeModule): ThreeTypes.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 132;
    const context = canvas.getContext('2d');

    if (context) {
      context.clearRect(0, 0, canvas.width, canvas.height);

      context.fillStyle = '#ffffff';
      context.font = '700 62px "Space Grotesk", Inter, sans-serif';
      context.fillText('InkPro', 18, 82);

      context.fillStyle = '#00e5ff';
      context.fillRect(20, 100, 74, 7);
      context.fillStyle = '#e6007e';
      context.fillRect(102, 100, 40, 7);
      context.fillStyle = '#ffd23f';
      context.fillRect(150, 100, 26, 7);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private createGlowTexture(THREE: ThreeModule): ThreeTypes.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext('2d');

    if (context) {
      const gradient = context.createRadialGradient(128, 128, 8, 128, 128, 128);
      gradient.addColorStop(0, 'rgba(0, 229, 255, 0.55)');
      gradient.addColorStop(0.45, 'rgba(0, 191, 209, 0.22)');
      gradient.addColorStop(1, 'rgba(0, 191, 209, 0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, 256, 256);
    }

    return new THREE.CanvasTexture(canvas);
  }

  private createShadowTexture(THREE: ThreeModule): ThreeTypes.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext('2d');

    if (context) {
      const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
      gradient.addColorStop(0, 'rgba(4, 14, 29, 0.42)');
      gradient.addColorStop(0.55, 'rgba(4, 14, 29, 0.16)');
      gradient.addColorStop(1, 'rgba(4, 14, 29, 0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, 256, 256);
    }

    return new THREE.CanvasTexture(canvas);
  }

  private disposeObject(object: ThreeTypes.Object3D | undefined): void {
    if (!object) return;

    object.traverse((child) => {
      const mesh = child as ThreeTypes.Mesh;
      mesh.geometry?.dispose();

      const material = mesh.material;
      if (!material) return;

      const materials = Array.isArray(material) ? material : [material];
      for (const item of materials) {
        const standard = item as ThreeTypes.MeshStandardMaterial;
        standard.map?.dispose();
        item.dispose();
      }
    });
  }
}
