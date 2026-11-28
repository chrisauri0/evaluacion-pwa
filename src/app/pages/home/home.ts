import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PostsService } from '../../services/posts.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink, DatePipe],
  template: `
    <img
      class="hero"
      src="images/main-image.jpg"
      srcset="images/main-image-sm.jpg 480w, images/main-image.jpg 900w"
      sizes="100vw"
      width="900"
      height="200"
      fetchpriority="high"
      alt="Campus de la UTEQ"
    />

    <section class="page">
      <h1 class="section-title">Comparte tus momentos</h1>

      <div class="status-row">
        <span class="chip" [class.chip-warn]="store.source() !== 'red'">{{ sourceLabel() }}</span>
        <button type="button" class="btn btn-outline" (click)="refresh()" [disabled]="store.loading()">
          {{ store.loading() ? 'Actualizando…' : 'Actualizar' }}
        </button>
      </div>

      @if (store.pendingCount() > 0) {
        <p class="note">
          {{ store.pendingCount() }} publicación(es) esperan conexión para enviarse.
        </p>
      }

      @for (post of store.posts(); track post.id) {
        <a class="card" [routerLink]="['/post', post.id]">
          <div class="card-media">
            @if (post.image) {
              <img [src]="post.image" alt="" loading="lazy" decoding="async" (error)="hideImage($event)" />
            }
            <h2 class="card-title">{{ post.title }}</h2>
            @if (post.pending) {
              <span class="badge">Pendiente de enviar</span>
            }
          </div>
          <div class="card-body">
            <span>📍 {{ post.location }}</span>
            @if (post.createdAt) {
              <small>{{ post.createdAt | date: 'd MMM y, h:mm a' }}</small>
            }
          </div>
        </a>
      } @empty {
        @if (!store.loading()) {
          <p class="empty">Todavía no hay publicaciones. Toca “Publicar” para crear la primera.</p>
        }
      }
    </section>

    <a routerLink="/nuevo" class="fab" aria-label="Nueva publicación">+</a>
  `,
})
export class HomePage implements OnInit {
  protected readonly store = inject(PostsService);

  ngOnInit(): void {
    void this.store.load();
  }

  protected sourceLabel(): string {
    switch (this.store.source()) {
      case 'red':
        return 'Datos desde la red';
      case 'local':
        return 'Datos guardados en el dispositivo';
      default:
        return 'Sin datos todavía';
    }
  }

  protected async refresh(): Promise<void> {
    await this.store.flush();
    await this.store.load();
  }

  protected hideImage(event: Event): void {
    (event.target as HTMLImageElement).style.display = 'none';
  }
}
