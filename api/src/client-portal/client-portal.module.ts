import { Module } from '@nestjs/common';
import { AdminFormsController } from './admin-forms.controller';
import { PortalController } from './portal.controller';
import { DynamicFormsService } from './dynamic-forms.service';
import { FormResponsesService } from './form-responses.service';
import { InvoicesService } from './invoices.service';
import { PortalService } from './portal.service';

@Module({
  controllers: [AdminFormsController, PortalController],
  providers: [
    DynamicFormsService,
    FormResponsesService,
    InvoicesService,
    PortalService,
  ],
  exports: [DynamicFormsService, FormResponsesService, InvoicesService],
})
export class ClientPortalModule {}
