-- AlterTable
ALTER TABLE "ClientPayment" ADD COLUMN     "documentName" TEXT,
ADD COLUMN     "documentUrl" TEXT;

-- AlterTable
ALTER TABLE "ProjectDocument" ADD COLUMN     "category" TEXT;
