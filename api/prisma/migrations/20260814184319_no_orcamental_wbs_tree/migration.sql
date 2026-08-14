-- CreateEnum
CREATE TYPE "BudgetNodeLevel" AS ENUM ('EDIFICIO', 'ESPECIALIDADE', 'CAPITULO');

-- CreateTable
CREATE TABLE "no_orcamental" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "projectoId" TEXT NOT NULL,
    "parentId" TEXT,
    "nivel" "BudgetNodeLevel" NOT NULL,
    "codigo" TEXT NOT NULL,
    "designacao" TEXT NOT NULL,
    "criadoPor" TEXT,
    "actualizadoPor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "no_orcamental_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "no_orcamental_companyId_projectoId_idx" ON "no_orcamental"("companyId", "projectoId");

-- CreateIndex
CREATE INDEX "no_orcamental_parentId_idx" ON "no_orcamental"("parentId");

-- CreateIndex
CREATE UNIQUE INDEX "no_orcamental_projectoId_parentId_codigo_key" ON "no_orcamental"("projectoId", "parentId", "codigo");

-- AddForeignKey
ALTER TABLE "no_orcamental" ADD CONSTRAINT "no_orcamental_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "no_orcamental" ADD CONSTRAINT "no_orcamental_projectoId_fkey" FOREIGN KEY ("projectoId") REFERENCES "projecto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "no_orcamental" ADD CONSTRAINT "no_orcamental_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "no_orcamental"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
