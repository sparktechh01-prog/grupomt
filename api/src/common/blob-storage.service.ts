import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';

export interface StoredFile {
  url: string;
  filename: string;
  mimeType: string;
}

/**
 * Guarda ficheiros no Vercel Blob quando BLOB_READ_WRITE_TOKEN está definido;
 * caso contrário, cai para disco local em `uploads/<folder>/`, servido em
 * `/uploads/*` (ver app.useStaticAssets em main.ts). Isto permite trocar só a
 * variável de ambiente em produção sem alterar código.
 */
@Injectable()
export class BlobStorageService {
  async upload(file: Express.Multer.File, folder: string): Promise<StoredFile> {
    const maxFileSize = Number(
      process.env.UPLOAD_MAX_FILE_SIZE_BYTES ?? 10 * 1024 * 1024,
    );
    if (!file || file.size <= 0 || file.size > maxFileSize) {
      throw new BadRequestException(
        `Ficheiro inválido ou superior a ${maxFileSize} bytes.`,
      );
    }
    if (!/^[\w-]+$/.test(folder)) {
      throw new BadRequestException('Destino de upload inválido.');
    }
    const safeName = file.originalname.replace(/[^\w.\-]+/g, '_');
    const key = `${folder}/${randomUUID()}-${safeName}`;

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const { put } = await import('@vercel/blob');
      const blob = await put(key, file.buffer, {
        access: 'public',
        token: process.env.BLOB_READ_WRITE_TOKEN,
        contentType: file.mimetype,
      });
      return {
        url: blob.url,
        filename: file.originalname,
        mimeType: file.mimetype,
      };
    }

    if (
      process.env.NODE_ENV === 'production' &&
      process.env.ALLOW_LOCAL_UPLOADS !== 'true'
    ) {
      throw new BadRequestException(
        'Armazenamento de ficheiros local não permitido em produção.',
      );
    }
    const dir = join(process.cwd(), 'uploads', folder);
    await mkdir(dir, { recursive: true });
    const diskName = `${randomUUID()}-${safeName}`;
    await writeFile(join(dir, diskName), file.buffer);

    return {
      url: `/uploads/${folder}/${diskName}`,
      filename: file.originalname,
      mimeType: file.mimetype,
    };
  }
}
