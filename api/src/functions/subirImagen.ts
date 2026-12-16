import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { obtenerSession } from '../aplicacion/helpers/auth';
import { subirArchivoABlob } from '../services/BlobStorageService';

const MIME_PERMITIDOS = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/x-icon',
  'image/vnd.microsoft.icon',
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function subirImagen(
  request: HttpRequest,
  context: InvocationContext,
): Promise<HttpResponseInit> {
  try {
    const { error } = obtenerSession(request);
    if (error) {
      return { status: error.status, jsonBody: { error: error.message } };
    }

    const formData = await request.formData();
    const fileEntry: any = formData.get('file');
    const tenantRaw = (formData.get('tenant') || formData.get('id') || '').toString().trim();
    const carpetaRaw = (formData.get('carpeta') || 'assets').toString().trim();
    const tipoRaw = (formData.get('tipo') || 'logo').toString().trim();
    const containerRaw = (formData.get('container') || '').toString().trim();

    if (!fileEntry || typeof fileEntry.arrayBuffer !== 'function') {
      return {
        status: 400,
        jsonBody: { error: 'Debe adjuntar un archivo en el campo "file"' },
      };
    }

    if (!tenantRaw) {
      return {
        status: 400,
        jsonBody: { error: 'Debe indicar el identificador del tenant ("tenant" o "id")' },
      };
    }

    const contentType = (fileEntry.type || '').toLowerCase();
    if (contentType && !MIME_PERMITIDOS.has(contentType)) {
      return {
        status: 400,
        jsonBody: {
          error: 'Formato de imagen no permitido. Usa PNG, JPG, WEBP, GIF, SVG o ICO.',
        },
      };
    }

    const buffer = await fileEntry.arrayBuffer();
    if (buffer.byteLength === 0) {
      return { status: 400, jsonBody: { error: 'El archivo está vacío' } };
    }

    if (buffer.byteLength > MAX_FILE_SIZE_BYTES) {
      return {
        status: 400,
        jsonBody: { error: 'El archivo excede el tamaño máximo permitido (5 MB)' },
      };
    }

    const resultado = await subirArchivoABlob({
      buffer,
      fileName: fileEntry.name || `${tipoRaw}.png`,
      contentType: contentType || 'image/png',
      tenant: tenantRaw,
      carpeta: carpetaRaw,
      tipo: tipoRaw,
      containerName: containerRaw || undefined,
    });

    return {
      status: 200,
      jsonBody: resultado,
    };
  } catch (error: any) {
    context.error('Error al subir imagen a Blob Storage:', error);
    return {
      status: 500,
      jsonBody: { error: error?.message || 'Error interno al subir la imagen' },
    };
  }
}

app.http('subirImagen', {
  route: 'subirImagen',
  methods: ['POST'],
  authLevel: 'anonymous',
  handler: subirImagen,
});
