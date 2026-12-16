import {
  ContainerClient,
  StorageSharedKeyCredential,
} from '@azure/storage-blob';

export interface SubirArchivoParams {
  buffer: ArrayBuffer | Buffer;
  fileName: string;
  contentType: string;
  tenant: string;
  carpeta?: string;
  tipo?: string;
  containerName?: string;
}

export interface SubirArchivoResultado {
  url: string;
  blobPath: string;
  container: string;
  fileName: string;
}

const EXTENSIONES_POR_MIME: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'image/x-icon': '.ico',
  'image/vnd.microsoft.icon': '.ico',
};

function sanitizarSegmento(valor: string): string {
  return valor
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]/g, '');
}

function sanitizarCarpeta(carpeta: string): string {
  return carpeta
    .split('/')
    .map((seg) => sanitizarSegmento(seg))
    .filter(Boolean)
    .join('/');
}

function resolverExtension(fileName: string, contentType: string): string {
  const lastDotIndex = fileName.lastIndexOf('.');
  if (lastDotIndex >= 0 && lastDotIndex < fileName.length - 1) {
    const ext = fileName
      .substring(lastDotIndex)
      .toLowerCase()
      .replace(/[^.a-z0-9]/g, '');
    if (ext.length > 1 && ext.length <= 6) {
      return ext;
    }
  }
  return EXTENSIONES_POR_MIME[contentType.toLowerCase()] || '';
}

export async function subirArchivoABlob(
  params: SubirArchivoParams,
): Promise<SubirArchivoResultado> {
  const accountName = process.env.Azure_Storage_AccountName;
  const accountKey = process.env.Azure_Storage_AccountKey;

  if (!accountName || !accountKey) {
    throw new Error(
      'Faltan variables de entorno Azure_Storage_AccountName o Azure_Storage_AccountKey',
    );
  }

  const tenantLimpio = sanitizarSegmento(params.tenant);
  if (!tenantLimpio) {
    throw new Error('El identificador del tenant es inválido o está vacío');
  }

  const containerName = sanitizarSegmento(
    params.containerName || process.env.Azure_Storage_ContainerName || 'publico',
  );
  if (!containerName) {
    throw new Error('El nombre del contenedor es inválido');
  }

  const carpetaLimpia = sanitizarCarpeta(params.carpeta || 'assets');
  const tipoLimpio = sanitizarSegmento(params.tipo || 'archivo') || 'archivo';
  const extension = resolverExtension(params.fileName, params.contentType);
  const newFileName = `${tipoLimpio}-${Date.now()}${extension}`;

  const blobPath = carpetaLimpia
    ? `${tenantLimpio}/${carpetaLimpia}/${newFileName}`
    : `${tenantLimpio}/${newFileName}`;

  const sharedKeyCredential = new StorageSharedKeyCredential(accountName, accountKey);
  const baseUrl = `https://${accountName}.blob.core.windows.net`;
  const containerClient = new ContainerClient(
    `${baseUrl}/${containerName}`,
    sharedKeyCredential,
  );

  const blockBlobClient = containerClient.getBlockBlobClient(blobPath);

  await blockBlobClient.uploadData(params.buffer, {
    blobHTTPHeaders: {
      blobContentType: params.contentType || 'application/octet-stream',
      blobCacheControl: 'public, max-age=31536000',
    },
  });

  const publicBaseUrl = process.env.Azure_Storage_PublicBaseUrl?.replace(/\/+$/, '');
  const url = publicBaseUrl
    ? `${publicBaseUrl}/${containerName}/${blobPath}`
    : blockBlobClient.url;

  return {
    url,
    blobPath,
    container: containerName,
    fileName: newFileName,
  };
}
