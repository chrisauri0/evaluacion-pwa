import { Injectable, signal } from '@angular/core';

export type PermissionState = NotificationPermission | 'unsupported';

/** Notificaciones mostradas a través del service worker (funcionan con la app instalada). */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly supported = 'Notification' in window;
  readonly permission = signal<PermissionState>(
    'Notification' in window ? Notification.permission : 'unsupported',
  );

  async request(): Promise<PermissionState> {
    if (!this.supported) {
      return 'unsupported';
    }
    const result = await Notification.requestPermission();
    this.permission.set(result);
    return result;
  }

  /** Muestra una notificación. Devuelve false si no hay permiso o falla. */
  async notify(title: string, body: string): Promise<boolean> {
    if (!this.supported || Notification.permission !== 'granted') {
      return false;
    }
    const options: NotificationOptions = {
      body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: 'uteqgram',
      // Formato que entiende el service worker de Angular al tocar la notificación.
      data: {
        onActionClick: {
          default: { operation: 'navigateLastFocusedOrOpen', url: '/' },
        },
      },
    };
    try {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          await registration.showNotification(title, options);
          return true;
        }
      }
      new Notification(title, options);
      return true;
    } catch {
      return false;
    }
  }
}
