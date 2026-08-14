import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { ScopedPrismaService } from './common/scoped-prisma.service';

/**
 * `PrismaService` — cliente sem âmbito. Usar só para tabelas que não pertencem
 * a nenhuma empresa (User, Papel, Permissao) ou para leituras consolidadas de
 * grupo (§2.3 regra 3: o nível de grupo é estritamente de leitura).
 *
 * `ScopedPrismaService` — cliente com `companyId` aplicado automaticamente a
 * todo o modelo registado em COMPANY_SCOPED_MODELS. É o que os serviços de
 * domínio devem injectar. Request-scoped: resolve a empresa activa da sessão.
 *
 * Injectar `PrismaService` num serviço de domínio é legítimo mas deve ser
 * deliberado — é pesquisável numa revisão precisamente por ser a excepção.
 */
@Global()
@Module({
  providers: [PrismaService, ScopedPrismaService],
  exports: [PrismaService, ScopedPrismaService],
})
export class PrismaModule {}
