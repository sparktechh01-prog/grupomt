import { BadRequestException } from '@nestjs/common';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';

/**
 * Tipos aceites nos endpoints de anexo/documento. Ajustar aqui cobre todos os
 * pontos de upload — ver uso de UPLOAD_OPTIONS abaixo.
 */
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

function resolveMaxFileSizeBytes(): number {
  const raw = Number(process.env.UPLOAD_MAX_FILE_SIZE_BYTES);
  return Number.isFinite(raw) && raw > 0 ? raw : 10 * 1024 * 1024;
}

/**
 * Opções de Multer partilhadas por todos os endpoints com FileInterceptor —
 * aplica o limite de tamanho e a lista de tipos aceites antes do ficheiro ser
 * totalmente armazenado em memória, em vez de só validar depois em
 * BlobStorageService.upload().
 */
export const UPLOAD_OPTIONS: MulterOptions = {
  limits: {
    fileSize: resolveMaxFileSizeBytes(),
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      callback(
        new BadRequestException(
          `Tipo de ficheiro não permitido: ${file.mimetype}`,
        ),
        false,
      );
      return;
    }
    callback(null, true);
  },
};
