import { Component, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';
import { ConnectivityService } from './services/connectivity.service';
import { InstallService } from './services/install.service';
import { NotificationService } from './services/notification.service';
import { PostsService } from './services/posts.service';
import { ToastService } from './services/toast.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="topbar">
      <a routerLink="/" class="brand">UTEQGram</a>
      <div class="topbar-actions">
        @if (installer.canInstall()) {
          <button type="button" class="btn btn-light" (click)="installer.install()">
            Instalar app
          </button>
        }
        @if (notifications.supported && notifications.permission() === 'default') {
          <button type="button" class="btn btn-accent" (click)="enableNotifications()">
            Habilitar notificaciones
          </button>
        }
      </div>
    </header>

    @if (!connectivity.online()) {
      <div class="banner banner-offline" role="status">
        Sin conexión: puedes seguir usando la app. Lo que publiques se enviará al reconectar.
      </div>
    }
    @if (updateReady()) {
      <div class="banner banner-update" role="status">
        Hay una versión nueva de UTEQGram.
        <button type="button" class="btn btn-light" (click)="applyUpdate()">Actualizar</button>
      </div>
    }

    <main class="content">
      <router-outlet />
    </main>

    @if (toast.message()) {
      <div class="toast" role="status" aria-live="polite">{{ toast.message() }}</div>
    }

    <nav class="tabbar" aria-label="Navegación principal">
      <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
        <span class="tab-icon" aria-hidden="true">🏠</span>Inicio
      </a>
      <a routerLink="/nuevo" routerLinkActive="active">
        <span class="tab-icon" aria-hidden="true">📷</span>Publicar
      </a>
      <a routerLink="/ayuda" routerLinkActive="active">
        <span class="tab-icon" aria-hidden="true">❓</span>Ayuda
      </a>
    </nav>
  `,
})
export class App {
  protected readonly installer = inject(InstallService);
  protected readonly notifications = inject(NotificationService);
  protected readonly connectivity = inject(ConnectivityService);
  protected readonly toast = inject(ToastService);
  private readonly posts = inject(PostsService);
  private readonly swUpdate = inject(SwUpdate);

  protected readonly updateReady = signal(false);

  constructor() {
    // Al recuperar la conexión (y al abrir la app) se envía la cola de publicaciones offline.
    effect(() => {
      if (this.connectivity.online()) {
        untracked(() => void this.posts.flush());
      }
    });

    if (this.swUpdate.isEnabled) {
      this.swUpdate.versionUpdates
        .pipe(filter((event): event is VersionReadyEvent => event.type === 'VERSION_READY'))
        .subscribe(() => this.updateReady.set(true));
    }
  }

  protected async enableNotifications(): Promise<void> {
    const result = await this.notifications.request();
    if (result === 'granted') {
      await this.notifications.notify(
        'Notificaciones activadas',
        'Te avisaremos cuando tus publicaciones se envíen.',
      );
    } else {
      this.toast.show('No se activaron las notificaciones.');
    }
  }

  protected async applyUpdate(): Promise<void> {
    await this.swUpdate.activateUpdate();
    document.location.reload();
  }
}
