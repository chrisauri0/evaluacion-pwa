import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PostsService } from '../../services/posts.service';

@Component({
  selector: 'app-post-detail',
  imports: [RouterLink, DatePipe],
  template: `
    <section class="page">
      <a routerLink="/" class="back">← Volver</a>

      @if (post(); as p) {
        <article class="detail">
          @if (p.image) {
            <img class="detail-image" [src]="p.image" [alt]="p.title" />
          }
          <h1 class="section-title">{{ p.title }}</h1>
          <p>📍 {{ p.location }}</p>
          @if (p.createdAt) {
            <p class="muted">{{ p.createdAt | date: 'fullDate' }} · {{ p.createdAt | date: 'shortTime' }}</p>
          }
          @if (p.pending) {
            <p class="note">Esta publicación está guardada en el dispositivo y se enviará al reconectar.</p>
          }
        </article>
      } @else {
        <p class="empty">
          {{ store.loading() ? 'Cargando…' : 'No se encontró la publicación.' }}
        </p>
      }
    </section>
  `,
})
export class PostDetailPage implements OnInit {
  /** Llega desde la ruta /post/:id (withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly store = inject(PostsService);
  protected readonly post = computed(() => this.store.posts().find((p) => p.id === this.id()));

  ngOnInit(): void {
    if (this.store.posts().length === 0) {
      void this.store.load();
    }
  }
}
