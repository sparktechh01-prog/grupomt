import { Module } from '@nestjs/common';
import { ClientsModule } from '../clients/clients.module';
import { BlobStorageService } from '../common/blob-storage.service';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';

@Module({
  imports: [ClientsModule],
  controllers: [ProjectsController],
  providers: [ProjectsService, BlobStorageService],
  exports: [ProjectsService],
})
export class ProjectsModule {}
