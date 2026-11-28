import { Injectable, inject, signal } from '@angular/core';
import { NewPostInput, Post } from '../models/post';
import { POSTS_QUERY_URL, POSTS_URL } from '../config';
import { LocalDbService, StoreName } from './local-db.service';
import { NotificationService } from './notification.service';
import { ToastService } from './toast.service';

export type DataSource = 'red' | 'local' | 'ninguna';
export type CreateResult = 'enviado' | 'en-cola';

/**
 * Capa de datos de la app:
 * - Remoto: Firebase Realtime Database (REST).
 * - Local: caché en IndexedDB de lo último que se descargó.
 * - Offline: cola (outbox) en IndexedDB que se envía al volver la conexión.
 */
@Injectable({ providedIn: 'root' })
export class PostsService {
  private readonly db = inject(LocalDbService);
  private readonly notifications = inject(NotificationService);
  private readonly toast = inject(ToastService);

  readonly posts = signal<Post[]>([]);
  readonly loading = signal(false);
  readonly source = signal<DataSource>('ninguna');
  readonly pendingCount = signal(0);
  private syncing = false;

  /** Carga primero lo guardado en el dispositivo y luego intenta actualizar desde la red. */
  async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [cached, outbox] = await Promise.all([
        this.safeGetAll('posts'),
        this.safeGetAll('outbox'),
      ]);
      if (cached.length || outbox.length) {
        this.show(cached, outbox);
        this.source.set('local');
      }
      try {
        const remote = await this.fetchRemote();
        await this.safeReplace('posts', remote);
        this.show(remote, outbox);
        this.source.set('red');
      } catch {
        // Sin red: se queda lo que hay en el dispositivo.
        if (!cached.length && !outbox.length) {
          this.posts.set([]);
          this.source.set('ninguna');
        }
      }
    } finally {
      this.loading.set(false);
    }
  }

  /** Crea una publicación: la envía si hay red; si no, la guarda en la cola offline. */
  async create(input: NewPostInput): Promise<CreateResult> {
    const createdAt = new Date().toISOString();
    const post: Post = { id: createdAt, createdAt, ...input };

    if (navigator.onLine) {
      try {
        await this.send(post);
        await this.load();
        await this.notifications.notify('Publicación creada', `“${post.title}” ya está en UTEQGram.`);
        return 'enviado';
      } catch {
        // Falló el envío: se guarda en la cola.
      }
    }
    await this.db.put('outbox', post);
    await this.refreshFromLocal();
    await this.notifications.notify(
      'Guardado sin conexión',
      `“${post.title}” se enviará cuando vuelva el internet.`,
    );
    return 'en-cola';
  }

  /** Envía la cola offline al servidor. Devuelve cuántas publicaciones se enviaron. */
  async flush(): Promise<number> {
    if (this.syncing || !navigator.onLine) {
      return 0;
    }
    this.syncing = true;
    let sent = 0;
    try {
      const outbox = await this.safeGetAll('outbox');
      for (const post of outbox) {
        try {
          await this.send(post);
          await this.db.remove('outbox', post.id);
          sent++;
        } catch {
          break;
        }
      }
      if (sent > 0) {
        await this.load();
        const message = `${sent} publicación(es) sincronizada(s).`;
        this.toast.show(message);
        await this.notifications.notify('Publicaciones sincronizadas', message);
      }
    } finally {
      this.syncing = false;
    }
    return sent;
  }

  private async send(post: Post): Promise<void> {
    const { id, title, location, image, createdAt } = post;
    const response = await fetch(POSTS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ id, title, location, image, createdAt }),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
  }

  private async fetchRemote(): Promise<Post[]> {
    const response = await fetch(POSTS_QUERY_URL, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = (await response.json()) as Record<string, Partial<Post>> | null;
    return Object.entries(data ?? {}).map(([key, value]) => this.normalize(key, value));
  }

  private normalize(key: string, value: Partial<Post>): Post {
    const id = typeof value.id === 'string' && value.id ? value.id : key;
    let createdAt = typeof value.createdAt === 'string' ? value.createdAt : '';
    if (!createdAt && !Number.isNaN(Date.parse(id))) {
      createdAt = new Date(id).toISOString();
    }
    return {
      id,
      title: value.title ?? '',
      location: value.location ?? '',
      image: typeof value.image === 'string' ? value.image : '',
      createdAt,
    };
  }

  private async refreshFromLocal(): Promise<void> {
    const [cached, outbox] = await Promise.all([
      this.safeGetAll('posts'),
      this.safeGetAll('outbox'),
    ]);
    this.show(cached, outbox);
    if (this.source() === 'ninguna') {
      this.source.set('local');
    }
  }

  /** Mezcla lo del servidor con la cola pendiente y ordena de más nuevo a más viejo. */
  private show(remote: Post[], outbox: Post[]): void {
    const pending = outbox.map((post) => ({ ...post, pending: true }));
    const all = [...pending, ...remote].sort((a, b) =>
      (b.createdAt || b.id).localeCompare(a.createdAt || a.id),
    );
    this.posts.set(all);
    this.pendingCount.set(outbox.length);
  }

  private async safeGetAll(store: StoreName): Promise<Post[]> {
    try {
      return await this.db.getAll(store);
    } catch {
      return [];
    }
  }

  private async safeReplace(store: StoreName, posts: Post[]): Promise<void> {
    try {
      await this.db.replaceAll(store, posts);
    } catch {
      // IndexedDB no disponible (por ejemplo, modo privado): la app sigue funcionando sin caché.
    }
  }
}
