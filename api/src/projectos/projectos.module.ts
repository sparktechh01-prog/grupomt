import { Module } from '@nestjs/common';
import { ProjectosController } from './projectos.controller';
import { ProjectosService } from './projectos.service';
import { NoOrcamentalController } from './no-orcamental.controller';
import { NoOrcamentalService } from './no-orcamental.service';
import { ArtigosService } from './artigos.service';
// PrismaModule (ScopedPrismaService, PrismaService) e AuditModule são
// @Global() — disponíveis aqui sem import explícito.

@Module({
  controllers: [ProjectosController, NoOrcamentalController],
  providers: [ProjectosService, NoOrcamentalService, ArtigosService],
  exports: [ProjectosService, NoOrcamentalService, ArtigosService],
})
export class ProjectosModule {}
