import { Component, ElementRef, OnDestroy, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CameraService, Facing } from '../../services/camera.service';
import { PostsService } from '../../services/posts.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-new-post',
  template: `
    <section class="page">
      <h1 class="section-title">Nueva publicación</h1>

      <form class="form" (submit)="onSubmit($event)">
        <label for="title">Título</label>
        <input id="title" #titleInput type="text" autocomplete="off"
               [value]="title()" (input)="title.set(titleInput.value)" />

        <label for="location">Ubicación</label>
        <input id="location" #locationInput type="text" autocomplete="off"
               [value]="location()" (input)="location.set(locationInput.value)" />

        <label>Foto</label>
        <div class="camera-box">
          <video #video playsinline muted [class.hidden]="!cameraOn()"></video>
          @if (photo()) {
            <img class="preview" [src]="photo()" alt="Vista previa de la foto" />
          }
          @if (!cameraOn() && !photo()) {
            <p class="muted">Aún no hay foto. Usa la cámara o elige una imagen.</p>
          }
        </div>

        <div class="btn-row">
          @if (cameraSupported) {
            @if (!cameraOn()) {
              <button type="button" class="btn btn-outline" (click)="openCamera()">
                {{ photo() ? 'Volver a tomar' : 'Abrir cámara' }}
              </button>
            } @else {
              <button type="button" class="btn btn-primary" (click)="takePhoto()">Tomar foto</button>
              <button type="button" class="btn btn-outline" (click)="switchCamera()">Cambiar cámara</button>
            }
          }
          <label class="btn btn-outline file-btn">
            Elegir imagen
            <input type="file" accept="image/*" capture="environment" hidden (change)="pickFile($event)" />
          </label>
          @if (photo()) {
            <button type="button" class="btn btn-text" (click)="photo.set('')">Quitar foto</button>
          }
        </div>

        @if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
        }

        <button type="submit" class="btn btn-accent btn-block" [disabled]="saving()">
          {{ saving() ? 'Guardando…' : 'Postear' }}
        </button>
      </form>
    </section>
  `,
})
export class NewPostPage implements OnDestroy {
  private readonly posts = inject(PostsService);
  private readonly camera = inject(CameraService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly title = signal('');
  protected readonly location = signal('');
  protected readonly photo = signal('');
  protected readonly cameraOn = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly cameraSupported = this.camera.supported;

  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');
  private facing: Facing = 'environment';

  protected async openCamera(): Promise<void> {
    this.error.set('');
    const element = this.video()?.nativeElement;
    if (!element) {
      return;
    }
    try {
      await this.camera.start(element, this.facing);
      this.photo.set('');
      this.cameraOn.set(true);
    } catch (err) {
      this.cameraOn.set(false);
      this.error.set(this.cameraMessage(err));
    }
  }

  protected async switchCamera(): Promise<void> {
    this.facing = this.facing === 'environment' ? 'user' : 'environment';
    await this.openCamera();
  }

  protected takePhoto(): void {
    const element = this.video()?.nativeElement;
    if (!element) {
      return;
    }
    try {
      this.photo.set(this.camera.capture(element));
      this.camera.stop();
      this.cameraOn.set(false);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'No se pudo tomar la foto.');
    }
  }

  protected async pickFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    this.error.set('');
    try {
      this.photo.set(await this.camera.fileToDataUrl(file));
      this.camera.stop();
      this.cameraOn.set(false);
    } catch {
      this.error.set('No se pudo leer la imagen.');
    } finally {
      input.value = '';
    }
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.title().trim() || !this.location().trim()) {
      this.error.set('Llena el título y la ubicación.');
      return;
    }
    // Si la cámara sigue abierta al postear, se toma la foto automáticamente.
    if (this.cameraOn() && !this.photo()) {
      this.takePhoto();
    }
    this.error.set('');
    this.saving.set(true);
    try {
      const result = await this.posts.create({
        title: this.title().trim(),
        location: this.location().trim(),
        image: this.photo(),
      });
      this.camera.stop();
      this.toast.show(
        result === 'enviado'
          ? 'Publicación enviada.'
          : 'Sin conexión: se guardó en el dispositivo y se enviará al reconectar.',
      );
      await this.router.navigateByUrl('/');
    } catch {
      this.error.set('No se pudo guardar la publicación. Intenta de nuevo.');
    } finally {
      this.saving.set(false);
    }
  }

  ngOnDestroy(): void {
    this.camera.stop();
  }

  private cameraMessage(err: unknown): string {
    const name = err instanceof DOMException ? err.name : '';
    if (name === 'NotAllowedError') {
      return 'Permiso de cámara denegado. Actívalo en los ajustes del navegador o elige una imagen.';
    }
    if (name === 'NotFoundError') {
      return 'No se encontró ninguna cámara en este dispositivo.';
    }
    return 'No se pudo abrir la cámara. La página debe abrirse por HTTPS.';
  }
}
