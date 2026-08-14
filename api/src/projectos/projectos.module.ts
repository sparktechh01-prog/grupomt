import { Module } from '@nestjs/common';
import { ProjectosController } from './projectos.controller';
import { ProjectosService } from './projectos.service';
// PrismaModule (ScopedPrismaService, PrismaService) e AuditModule são
// @Global() — disponíveis aqui sem import explícito.

@Module({
  controllers: [ProjectosController],
  providers: [ProjectosService],
  exports: [ProjectosService],
})
export class ProjectosModule {}
