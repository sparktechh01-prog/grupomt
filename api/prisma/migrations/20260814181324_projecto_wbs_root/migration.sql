-- CreateEnum
CREATE TYPE "ProjectType" AS ENUM ('EMPREITADA_PUBLICA', 'EMPREITADA_PRIVADA', 'MANUTENCAO', 'PRESTACAO_SERVICOS');

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('PLANEAMENTO', 'ACTIVO', 'SUSPENSO', 'CONCLUIDO', 'EM_GARANTIA', 'ENCERRADO');

-- CreateTable
CREATE TABLE "sequence_counter" (
    "companyId" TEXT NOT NULL,
    "series" TEXT NOT NULL,
    "value" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "sequence_counter_pkey" PRIMARY KEY ("companyId","series")
);

-- CreateTable
CREATE TABLE "projecto" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "designacao" TEXT NOT NULL,
    "donoObra" TEXT NOT NULL,
    "financiador" TEXT,
    "fiscalizacao" TEXT,
    "tipo" "ProjectType" NOT NULL,
    "localizacao" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "valorContratado" DECIMAL(19,4) NOT NULL,
    "percentagemAdiantamento" DECIMAL(5,2),
    "percentagemContingencias" DECIMAL(5,2),
    "taxaIva" DECIMAL(5,2) NOT NULL DEFAULT 16,
    "dataConsignacao" TIMESTAMP(3),
    "prazoDias" INTEGER NOT NULL,
    "dataConclusaoPrevista" TIMESTAMP(3),
    "estado" "ProjectStatus" NOT NULL DEFAULT 'PLANEAMENTO',
    "gestorProjectoId" TEXT NOT NULL,
    "periodoGarantiaMeses" INTEGER,
    "criadoPor" TEXT,
    "actualizadoPor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "projecto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "projecto_companyId_estado_idx" ON "projecto"("companyId", "estado");

-- CreateIndex
CREATE UNIQUE INDEX "projecto_companyId_codigo_key" ON "projecto"("companyId", "codigo");

-- AddForeignKey
ALTER TABLE "projecto" ADD CONSTRAINT "projecto_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projecto" ADD CONSTRAINT "projecto_gestorProjectoId_fkey" FOREIGN KEY ("gestorProjectoId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
