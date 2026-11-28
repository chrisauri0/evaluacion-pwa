import { Injectable } from '@angular/core';

export type Facing = 'user' | 'environment';

/** Cámara del dispositivo (getUserMedia) y reducción de fotos a JPEG ligero. */
@Injectable({ providedIn: 'root' })
export class CameraService {
  readonly supported = !!navigator.mediaDevices?.getUserMedia;
  private stream: MediaStream | null = null;

  async start(video: HTMLVideoElement, facing: Facing): Promise<void> {
    this.stop();
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: facing } },
      audio: false,
    });
    video.srcObject = this.stream;
    await video.play();
  }

  stop(): void {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
  }

  /** Toma un fotograma del video y lo devuelve como data URL JPEG (máx. 800 px). */
  capture(video: HTMLVideoElement, maxSize = 800, quality = 0.7): string {
    const width = video.videoWidth;
    const height = video.videoHeight;
    if (!width || !height) {
      throw new Error('La cámara aún no está lista.');
    }
    return this.draw(video, width, height, maxSize, quality);
  }

  /** Reduce una imagen elegida de la galería (o tomada con la app de cámara del sistema). */
  async fileToDataUrl(file: File, maxSize = 800, quality = 0.7): Promise<string> {
    const bitmap = await createImageBitmap(file);
    try {
      return this.draw(bitmap, bitmap.width, bitmap.height, maxSize, quality);
    } finally {
      bitmap.close();
    }
  }

  private draw(
    source: CanvasImageSource,
    width: number,
    height: number,
    maxSize: number,
    quality: number,
  ): string {
    const scale = Math.min(1, maxSize / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('No se pudo procesar la imagen.');
    }
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  }
}
