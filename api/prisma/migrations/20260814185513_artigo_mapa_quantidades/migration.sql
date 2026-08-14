-- CreateEnum
CREATE TYPE "ArtigoUnidade" AS ENUM ('UN', 'ML', 'M2', 'M3', 'KG', 'VG', 'MES');

-- CreateTable
CREATE TABLE "artigo_mapa_quantidades" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "projectoId" TEXT NOT NULL,
    "capituloId" TEXT NOT NULL,
    "codigoArtigo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "unidade" "ArtigoUnidade" NOT NULL,
    "quantidadeContratada" DECIMAL(18,3) NOT NULL,
    "precoUnitario" DECIMAL(19,4) NOT NULL,
    "valorTotal" DECIMAL(19,4) NOT NULL,
    "quantidadeExecutada" DECIMAL(18,3) NOT NULL DEFAULT 0,
    "criadoPor" TEXT,
    "actualizadoPor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "artigo_mapa_quantidades_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "artigo_mapa_quantidades_companyId_projectoId_idx" ON "artigo_mapa_quantidades"("companyId", "projectoId");

-- CreateIndex
CREATE INDEX "artigo_mapa_quantidades_capituloId_idx" ON "artigo_mapa_quantidades"("capituloId");

-- CreateIndex
CREATE UNIQUE INDEX "artigo_mapa_quantidades_projectoId_codigoArtigo_key" ON "artigo_mapa_quantidades"("projectoId", "codigoArtigo");

-- AddForeignKey
ALTER TABLE "artigo_mapa_quantidades" ADD CONSTRAINT "artigo_mapa_quantidades_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artigo_mapa_quantidades" ADD CONSTRAINT "artigo_mapa_quantidades_projectoId_fkey" FOREIGN KEY ("projectoId") REFERENCES "projecto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artigo_mapa_quantidades" ADD CONSTRAINT "artigo_mapa_quantidades_capituloId_fkey" FOREIGN KEY ("capituloId") REFERENCES "no_orcamental"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
