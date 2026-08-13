import { Module } from '@nestjs/common';
import { LeadsModule } from '../leads/leads.module';
import { ClientsModule } from '../clients/clients.module';
import { ProjectsModule } from '../projects/projects.module';
import { BlobStorageService } from '../common/blob-storage.service';
import { ProposalsController } from './proposals.controller';
import { ProposalsService } from './proposals.service';
import { ProposalPdfService } from './proposal-pdf.service';

@Module({
  imports: [LeadsModule, ClientsModule, ProjectsModule],
  controllers: [ProposalsController],
  providers: [ProposalsService, BlobStorageService, ProposalPdfService],
  exports: [ProposalsService],
})
export class ProposalsModule {}
