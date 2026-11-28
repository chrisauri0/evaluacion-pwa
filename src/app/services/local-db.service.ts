import { Injectable } from '@angular/core';
import { Post } from '../models/post';

const DB_NAME = 'uteqgram-db';
const DB_VERSION = 1;

/** posts = caché local de lo que hay en el servidor; outbox = publicaciones creadas sin conexión. */
export type StoreName = 'posts' | 'outbox';

/** Acceso mínimo a IndexedDB (datos locales y offline). */
@Injectable({ providedIn: 'root' })
export class LocalDbService {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains('posts')) {
            db.createObjectStore('posts', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('outbox')) {
            db.createObjectStore('outbox', { keyPath: 'id' });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }
    return this.dbPromise;
  }

  private async tx<T>(
    store: StoreName,
    mode: IDBTransactionMode,
    work: (objectStore: IDBObjectStore) => IDBRequest | null,
  ): Promise<T> {
    const db = await this.open();
    return new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(store, mode);
      const request = work(transaction.objectStore(store));
      transaction.oncomplete = () => resolve((request ? request.result : undefined) as T);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  getAll(store: StoreName): Promise<Post[]> {
    return this.tx<Post[]>(store, 'readonly', (s) => s.getAll());
  }

  put(store: StoreName, post: Post): Promise<void> {
    return this.tx<void>(store, 'readwrite', (s) => s.put(post));
  }

  remove(store: StoreName, id: string): Promise<void> {
    return this.tx<void>(store, 'readwrite', (s) => s.delete(id));
  }

  /** Reemplaza todo el contenido de un store (usado para refrescar la caché). */
  replaceAll(store: StoreName, posts: Post[]): Promise<void> {
    return this.tx<void>(store, 'readwrite', (s) => {
      s.clear();
      for (const post of posts) {
        s.put(post);
      }
      return null;
    });
  }
}
