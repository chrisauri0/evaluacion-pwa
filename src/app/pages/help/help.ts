import { Component, OnInit, inject, signal } from '@angular/core';
import { CameraService } from '../../services/camera.service';
import { ConnectivityService } from '../../services/connectivity.service';
import { InstallService } from '../../services/install.service';
import { NotificationService } from '../../services/notification.service';
import { PostsService } from '../../services/posts.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-help',
  template: `
    <section class="page">
      <h1 class="section-title">Ayuda</h1>
      <p>
        UTEQGram te permite compartir momentos del campus. Funciona sin conexión: lo que publiques
        sin internet se guarda en tu dispositivo y se envía solo al reconectar.
      </p>

      <h2 class="section-subtitle">Instalar en el móvil</h2>
      <ul class="list">
        <li><strong>Android (Chrome):</strong> menú ⋮ → “Instalar app” o el botón “Instalar app” de arriba.</li>
        <li><strong>iPhone (Safari):</strong> botón Compartir → “Añadir a pantalla de inicio”.</li>
      </ul>

      <h2 class="section-subtitle">Estado de la app</h2>
      <table class="status-table">
        <tbody>
          <tr><th>Conexión</th><td>{{ connectivity.online() ? 'En línea' : 'Sin conexión' }}</td></tr>
          <tr><th>Service worker</th><td>{{ swActive() ? 'Activo' : 'No activo (modo desarrollo o primera visita)' }}</td></tr>
          <tr><th>App instalada</th><td>{{ installer.installed() ? 'Sí' : 'No' }}</td></tr>
          <tr><th>Notificaciones</th><td>{{ permissionLabel() }}</td></tr>
          <tr><th>Cámara</th><td>{{ camera.supported ? 'Disponible' : 'No disponible' }}</td></tr>
          <tr><th>Pendientes de enviar</th><td>{{ posts.pendingCount() }}</td></tr>
        </tbody>
      </table>

      <div class="btn-row">
        @if (notifications.permission() !== 'granted' && notifications.supported) {
          <button type="button" class="btn btn-accent" (click)="enable()">Habilitar notificaciones</button>
        }
        <button type="button" class="btn btn-outline" (click)="test()">Enviar notificación de prueba</button>
        <button type="button" class="btn btn-outline" (click)="sync()">Sincronizar ahora</button>
      </div>
    </section>
  `,
})
export class HelpPage implements OnInit {
  protected readonly connectivity = inject(ConnectivityService);
  protected readonly installer = inject(InstallService);
  protected readonly notifications = inject(NotificationService);
  protected readonly camera = inject(CameraService);
  protected readonly posts = inject(PostsService);
  private readonly toast = inject(ToastService);

  protected readonly swActive = signal(false);

  ngOnInit(): void {
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.getRegistration().then((registration) => {
        this.swActive.set(!!registration?.active);
      });
    }
  }

  protected permissionLabel(): string {
    switch (this.notifications.permission()) {
      case 'granted':
        return 'Permitidas';
      case 'denied':
        return 'Bloqueadas en el navegador';
      case 'default':
        return 'Sin decidir';
      default:
        return 'No compatibles';
    }
  }

  protected async enable(): Promise<void> {
    const result = await this.notifications.request();
    this.toast.show(result === 'granted' ? 'Notificaciones activadas.' : 'No se activaron las notificaciones.');
  }

  protected async test(): Promise<void> {
    const shown = await this.notifications.notify('UTEQGram', 'Notificación de prueba: todo funciona.');
    if (!shown) {
      this.toast.show('Primero habilita las notificaciones.');
    }
  }

  protected async sync(): Promise<void> {
    const sent = await this.posts.flush();
    this.toast.show(sent > 0 ? `${sent} publicación(es) enviada(s).` : 'No hay nada pendiente por enviar.');
  }
}
