-- CreateEnum
CREATE TYPE "PermissionLevel" AS ENUM ('C', 'R', 'A', 'T');

-- CreateEnum
CREATE TYPE "ModuleKey" AS ENUM ('CONFIGURACAO_EMPRESAS', 'UTILIZADORES_PERMISSOES', 'DASHBOARD_GRUPO', 'PROJECTOS', 'ORCAMENTOS_CRONOGRAMA', 'AUTOS_MEDICAO', 'RECEBIMENTOS', 'BAMS', 'REQUISICOES', 'COMPRAS_FORNECEDORES', 'STOCK_ARMAZENS', 'APROVISIONAMENTO', 'SUBEMPREITEIROS', 'REPOSITORIO_TECNICO', 'RECURSOS_HUMANOS', 'FOLHA_SALARIAL', 'ASSIDUIDADE', 'FROTA_TRANSPORTES', 'CONCURSOS', 'DESPESAS_GERAIS', 'RELATORIOS_EXPORTACOES', 'REGISTO_AUDITORIA');

-- CreateEnum
CREATE TYPE "RoleLevel" AS ENUM ('GRUPO', 'EMPRESA', 'PROJECTO', 'ARMAZEM');

-- CreateEnum
CREATE TYPE "ScopeType" AS ENUM ('EMPRESA', 'PROJECTOS', 'ARMAZENS', 'DIRECCAO');

-- CreateTable
CREATE TABLE "papel" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "level" "RoleLevel" NOT NULL,
    "system" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "papel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissao" (
    "id" TEXT NOT NULL,
    "papelId" TEXT NOT NULL,
    "module" "ModuleKey" NOT NULL,
    "level" "PermissionLevel" NOT NULL,

    CONSTRAINT "permissao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "atribuicao_acesso" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "papelId" TEXT NOT NULL,
    "ambitoTipo" "ScopeType" NOT NULL DEFAULT 'EMPRESA',
    "ambitoIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "limiteAprovacao" DECIMAL(19,4) NOT NULL DEFAULT 0,
    "validoDe" TIMESTAMP(3),
    "validoAte" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "concedidoPor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoPor" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "atribuicao_acesso_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "papel_key_key" ON "papel"("key");

-- CreateIndex
CREATE INDEX "permissao_module_idx" ON "permissao"("module");

-- CreateIndex
CREATE UNIQUE INDEX "permissao_papelId_module_key" ON "permissao"("papelId", "module");

-- CreateIndex
CREATE INDEX "atribuicao_acesso_userId_active_idx" ON "atribuicao_acesso"("userId", "active");

-- CreateIndex
CREATE INDEX "atribuicao_acesso_companyId_idx" ON "atribuicao_acesso"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "atribuicao_acesso_userId_companyId_papelId_key" ON "atribuicao_acesso"("userId", "companyId", "papelId");

-- AddForeignKey
ALTER TABLE "permissao" ADD CONSTRAINT "permissao_papelId_fkey" FOREIGN KEY ("papelId") REFERENCES "papel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atribuicao_acesso" ADD CONSTRAINT "atribuicao_acesso_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atribuicao_acesso" ADD CONSTRAINT "atribuicao_acesso_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atribuicao_acesso" ADD CONSTRAINT "atribuicao_acesso_papelId_fkey" FOREIGN KEY ("papelId") REFERENCES "papel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atribuicao_acesso" ADD CONSTRAINT "atribuicao_acesso_concedidoPor_fkey" FOREIGN KEY ("concedidoPor") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
