-- CreateEnum
CREATE TYPE "ClientKind" AS ENUM ('PESSOA_SINGULAR', 'EMPRESA');

-- CreateEnum
CREATE TYPE "FinancialEntryStatus" AS ENUM ('PENDENTE', 'PARCIAL', 'PAGO', 'ATRASADO');

-- AlterEnum: ProposalStatus — remap old values onto the new 6-state flow, preserving data
BEGIN;
CREATE TYPE "ProposalStatus_new" AS ENUM ('NAO_ENVIADA', 'EM_PREPARACAO', 'ENVIADA', 'EM_EXECUCAO', 'REVERTIDA', 'APROVADA');
ALTER TABLE "Proposal" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Proposal" ALTER COLUMN "status" TYPE "ProposalStatus_new" USING (
  CASE "status"::text
    WHEN 'DRAFT' THEN 'NAO_ENVIADA'
    WHEN 'SENT' THEN 'ENVIADA'
    WHEN 'UNDER_NEGOTIATION' THEN 'EM_PREPARACAO'
    WHEN 'ACCEPTED' THEN 'APROVADA'
    WHEN 'REJECTED' THEN 'REVERTIDA'
    WHEN 'EXPIRED' THEN 'REVERTIDA'
    ELSE 'NAO_ENVIADA'
  END
)::"ProposalStatus_new";
ALTER TYPE "ProposalStatus" RENAME TO "ProposalStatus_old";
ALTER TYPE "ProposalStatus_new" RENAME TO "ProposalStatus";
DROP TYPE "ProposalStatus_old";
ALTER TABLE "Proposal" ALTER COLUMN "status" SET DEFAULT 'NAO_ENVIADA';
COMMIT;

-- Proposals that were already ACCEPTED become locked under the new isLocked flag
ALTER TABLE "Proposal" ADD COLUMN "isLocked" BOOLEAN NOT NULL DEFAULT false;
UPDATE "Proposal" SET "isLocked" = true WHERE "status" = 'APROVADA';
ALTER TABLE "Proposal" ADD COLUMN "rejectionReasonItemId" TEXT;

-- category columns: enum -> free text (configurable via SettingListItem), preserving existing values
ALTER TABLE "ChecklistTemplate" ALTER COLUMN "category" TYPE TEXT USING "category"::text;
ALTER TABLE "Lead" ALTER COLUMN "category" TYPE TEXT USING "category"::text;
ALTER TABLE "Project" ALTER COLUMN "category" TYPE TEXT USING "category"::text;
ALTER TABLE "Proposal" ALTER COLUMN "category" TYPE TEXT USING "category"::text;
DROP TYPE "ProjectCategory";

-- AlterTable: SettingListItem (must exist before the seed insert below)
ALTER TABLE "SettingListItem" ADD COLUMN "required" BOOLEAN NOT NULL DEFAULT false;

-- Seed the two pre-existing categories as configurable SettingListItem entries
INSERT INTO "SettingListItem" ("id", "category", "label", "sortOrder", "required", "createdAt")
VALUES
  (gen_random_uuid()::text, 'ORDER_CATEGORY', 'EVENTO', 0, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'ORDER_CATEGORY', 'BRANDING', 1, false, CURRENT_TIMESTAMP)
ON CONFLICT ("category", "label") DO NOTHING;

-- AlterTable: Client
ALTER TABLE "Client" ADD COLUMN "clientType" "ClientKind" NOT NULL DEFAULT 'PESSOA_SINGULAR';

-- AlterTable: Lead — new date fields, backfill companyPlannedDate from the old proposalDueDate
ALTER TABLE "Lead" ADD COLUMN "clientRequestedDate" TIMESTAMP(3);
ALTER TABLE "Lead" ADD COLUMN "companyPlannedDate" TIMESTAMP(3);
ALTER TABLE "Lead" ADD COLUMN "eventStartDate" TIMESTAMP(3);
ALTER TABLE "Lead" ADD COLUMN "eventEndDate" TIMESTAMP(3);
UPDATE "Lead" SET "companyPlannedDate" = "proposalDueDate";
ALTER TABLE "Lead" DROP COLUMN "proposalDueDate";

-- AlterTable: attachments displayName
ALTER TABLE "LeadAttachment" ADD COLUMN "displayName" TEXT;
ALTER TABLE "ProposalAttachment" ADD COLUMN "displayName" TEXT;

-- CreateTable
CREATE TABLE "LeadRequirementItem" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeadRequirementItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProposalTechnicalItem" (
    "id" TEXT NOT NULL,
    "technicalId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "checked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProposalTechnicalItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancialEntry" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "supplierName" TEXT NOT NULL,
    "description" TEXT,
    "documentName" TEXT,
    "invoiceNumber" TEXT,
    "receiptUrl" TEXT,
    "receiptFilename" TEXT,
    "proofUrl" TEXT,
    "proofFilename" TEXT,
    "expectedAmountMzn" DECIMAL(14,2) NOT NULL,
    "paidAmountMzn" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "openBalanceMzn" DECIMAL(14,2) NOT NULL,
    "extraExpensesMzn" DECIMAL(14,2),
    "status" "FinancialEntryStatus" NOT NULL DEFAULT 'PENDENTE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinancialEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancialEntryAttachment" (
    "id" TEXT NOT NULL,
    "financialEntryId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "displayName" TEXT,
    "mimeType" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FinancialEntryAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LeadRequirementItem_leadId_itemId_key" ON "LeadRequirementItem"("leadId", "itemId");

-- CreateIndex
CREATE UNIQUE INDEX "ProposalTechnicalItem_technicalId_itemId_key" ON "ProposalTechnicalItem"("technicalId", "itemId");

-- AddForeignKey
ALTER TABLE "LeadRequirementItem" ADD CONSTRAINT "LeadRequirementItem_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadRequirementItem" ADD CONSTRAINT "LeadRequirementItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "SettingListItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Proposal" ADD CONSTRAINT "Proposal_rejectionReasonItemId_fkey" FOREIGN KEY ("rejectionReasonItemId") REFERENCES "SettingListItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProposalTechnicalItem" ADD CONSTRAINT "ProposalTechnicalItem_technicalId_fkey" FOREIGN KEY ("technicalId") REFERENCES "ProposalTechnical"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProposalTechnicalItem" ADD CONSTRAINT "ProposalTechnicalItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "SettingListItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialEntry" ADD CONSTRAINT "FinancialEntry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialEntryAttachment" ADD CONSTRAINT "FinancialEntryAttachment_financialEntryId_fkey" FOREIGN KEY ("financialEntryId") REFERENCES "FinancialEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
