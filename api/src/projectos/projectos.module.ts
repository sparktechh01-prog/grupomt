import { Module } from '@nestjs/common';
import { ProjectosController } from './projectos.controller';
import { ProjectosService } from './projectos.service';
import { NoOrcamentalController } from './no-orcamental.controller';
import { NoOrcamentalService } from './no-orcamental.service';
// PrismaModule (ScopedPrismaService, PrismaService) e AuditModule são
// @Global() — disponíveis aqui sem import explícito.

@Module({
  controllers: [ProjectosController, NoOrcamentalController],
  providers: [ProjectosService, NoOrcamentalService],
  exports: [ProjectosService, NoOrcamentalService],
})
export class ProjectosModule {}
