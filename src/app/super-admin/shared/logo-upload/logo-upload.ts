import { Component, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { environment } from '../../../../environments/environment';

interface SubirImagenResponse {
  url: string;
  blobPath: string;
  container: string;
  fileName: string;
}

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);

@Component({
  selector: 'app-logo-upload',
  imports: [CommonModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './logo-upload.html',
  styleUrl: './logo-upload.scss',
})
export class LogoUpload {
  private http = inject(HttpClient);

  tenantId = input<string>('');
  carpeta = input<string>('assets');
  tipo = input<string>('logo');
  logoUrl = input<string>('');

  logoUrlChange = output<string>();

  subiendo = signal(false);
  arrastrando = signal(false);
  errorMensaje = signal<string | null>(null);
  previewError = signal(false);

  onFileSelected(event: Event) {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (file) {
      this.subirArchivo(file);
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    if (!this.tenantId() || this.subiendo()) return;
    this.arrastrando.set(true);
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.arrastrando.set(false);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.arrastrando.set(false);
    if (!this.tenantId() || this.subiendo()) return;
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.subirArchivo(file);
    }
  }

  quitarLogo() {
    this.errorMensaje.set(null);
    this.previewError.set(false);
    this.logoUrlChange.emit('');
  }

  onPreviewError() {
    this.previewError.set(true);
  }

  onPreviewLoad() {
    this.previewError.set(false);
  }

  private async subirArchivo(file: File) {
    this.errorMensaje.set(null);

    const tenant = this.tenantId().trim();
    if (!tenant) {
      this.errorMensaje.set('Primero ingresa el Nombre Comercial para generar el ID del jardín.');
      return;
    }

    if (file.type && !ALLOWED_TYPES.has(file.type.toLowerCase())) {
      this.errorMensaje.set('Formato no permitido. Selecciona una imagen PNG, JPG, WEBP, GIF o SVG.');
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      this.errorMensaje.set('La imagen supera el límite máximo de 5 MB.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file, file.name);
    formData.append('tenant', tenant);
    formData.append('carpeta', this.carpeta());
    formData.append('tipo', this.tipo());

    this.subiendo.set(true);
    try {
      const resp = await firstValueFrom(
        this.http.post<SubirImagenResponse>(`${environment.api}subirImagen`, formData),
      );
      if (resp?.url) {
        this.previewError.set(false);
        this.logoUrlChange.emit(resp.url);
      } else {
        this.errorMensaje.set('No se recibió la URL del archivo subido.');
      }
    } catch (err: any) {
      this.errorMensaje.set(err?.error?.error || 'Error al subir la imagen. Intenta nuevamente.');
    } finally {
      this.subiendo.set(false);
    }
  }
}
