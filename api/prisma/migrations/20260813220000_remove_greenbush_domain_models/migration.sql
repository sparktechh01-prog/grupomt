-- AlterEnum
BEGIN;
CREATE TYPE "NotificationType_new" AS ENUM ('GENERIC');
ALTER TABLE "public"."Notification" ALTER COLUMN "type" DROP DEFAULT;
ALTER TABLE "Notification" ALTER COLUMN "type" TYPE "NotificationType_new" USING ("type"::text::"NotificationType_new");
ALTER TYPE "NotificationType" RENAME TO "NotificationType_old";
ALTER TYPE "NotificationType_new" RENAME TO "NotificationType";
DROP TYPE "public"."NotificationType_old";
ALTER TABLE "Notification" ALTER COLUMN "type" SET DEFAULT 'GENERIC';
COMMIT;

-- DropForeignKey
ALTER TABLE "Attendance" DROP CONSTRAINT "Attendance_projectId_fkey";

-- DropForeignKey
ALTER TABLE "Attendance" DROP CONSTRAINT "Attendance_recordedById_fkey";

-- DropForeignKey
ALTER TABLE "Attendance" DROP CONSTRAINT "Attendance_staffId_fkey";

-- DropForeignKey
ALTER TABLE "BundleItem" DROP CONSTRAINT "BundleItem_bundleId_fkey";

-- DropForeignKey
ALTER TABLE "BundleItem" DROP CONSTRAINT "BundleItem_itemId_fkey";

-- DropForeignKey
ALTER TABLE "CatalogItem" DROP CONSTRAINT "CatalogItem_supplierId_fkey";

-- DropForeignKey
ALTER TABLE "ChecklistTemplateItem" DROP CONSTRAINT "ChecklistTemplateItem_templateId_fkey";

-- DropForeignKey
ALTER TABLE "Client" DROP CONSTRAINT "Client_userId_fkey";

-- DropForeignKey
ALTER TABLE "ClientPayment" DROP CONSTRAINT "ClientPayment_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "ClientPayment" DROP CONSTRAINT "ClientPayment_projectId_fkey";

-- DropForeignKey
ALTER TABLE "ClientTag" DROP CONSTRAINT "ClientTag_clientId_fkey";

-- DropForeignKey
ALTER TABLE "ClientTag" DROP CONSTRAINT "ClientTag_tagId_fkey";

-- DropForeignKey
ALTER TABLE "CommunicationLog" DROP CONSTRAINT "CommunicationLog_clientId_fkey";

-- DropForeignKey
ALTER TABLE "CommunicationLog" DROP CONSTRAINT "CommunicationLog_recordedById_fkey";

-- DropForeignKey
ALTER TABLE "EquipmentAllocation" DROP CONSTRAINT "EquipmentAllocation_catalogItemId_fkey";

-- DropForeignKey
ALTER TABLE "EquipmentAllocation" DROP CONSTRAINT "EquipmentAllocation_projectId_fkey";

-- DropForeignKey
ALTER TABLE "FinancialEntry" DROP CONSTRAINT "FinancialEntry_projectId_fkey";

-- DropForeignKey
ALTER TABLE "FinancialEntryAttachment" DROP CONSTRAINT "FinancialEntryAttachment_financialEntryId_fkey";

-- DropForeignKey
ALTER TABLE "FormResponse" DROP CONSTRAINT "FormResponse_clientId_fkey";

-- DropForeignKey
ALTER TABLE "FormResponse" DROP CONSTRAINT "FormResponse_formId_fkey";

-- DropForeignKey
ALTER TABLE "FormResponse" DROP CONSTRAINT "FormResponse_projectId_fkey";

-- DropForeignKey
ALTER TABLE "FutureBriefing" DROP CONSTRAINT "FutureBriefing_clientId_fkey";

-- DropForeignKey
ALTER TABLE "FutureBriefing" DROP CONSTRAINT "FutureBriefing_convertedLeadId_fkey";

-- DropForeignKey
ALTER TABLE "Invoice" DROP CONSTRAINT "Invoice_clientId_fkey";

-- DropForeignKey
ALTER TABLE "Invoice" DROP CONSTRAINT "Invoice_projectId_fkey";

-- DropForeignKey
ALTER TABLE "Lead" DROP CONSTRAINT "Lead_clientId_fkey";

-- DropForeignKey
ALTER TABLE "Lead" DROP CONSTRAINT "Lead_ownerId_fkey";

-- DropForeignKey
ALTER TABLE "LeadAttachment" DROP CONSTRAINT "LeadAttachment_leadId_fkey";

-- DropForeignKey
ALTER TABLE "LeadCondition" DROP CONSTRAINT "LeadCondition_leadId_fkey";

-- DropForeignKey
ALTER TABLE "LeadRequirementItem" DROP CONSTRAINT "LeadRequirementItem_itemId_fkey";

-- DropForeignKey
ALTER TABLE "LeadRequirementItem" DROP CONSTRAINT "LeadRequirementItem_leadId_fkey";

-- DropForeignKey
ALTER TABLE "PhotoProof" DROP CONSTRAINT "PhotoProof_taskId_fkey";

-- DropForeignKey
ALTER TABLE "PhotoProof" DROP CONSTRAINT "PhotoProof_uploadedById_fkey";

-- DropForeignKey
ALTER TABLE "Project" DROP CONSTRAINT "Project_clientId_fkey";

-- DropForeignKey
ALTER TABLE "Project" DROP CONSTRAINT "Project_supervisorId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectDocument" DROP CONSTRAINT "ProjectDocument_projectId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectStatusHistory" DROP CONSTRAINT "ProjectStatusHistory_changedById_fkey";

-- DropForeignKey
ALTER TABLE "ProjectStatusHistory" DROP CONSTRAINT "ProjectStatusHistory_projectId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectTag" DROP CONSTRAINT "ProjectTag_projectId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectTag" DROP CONSTRAINT "ProjectTag_tagId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectTeam" DROP CONSTRAINT "ProjectTeam_projectId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectTeam" DROP CONSTRAINT "ProjectTeam_userId_fkey";

-- DropForeignKey
ALTER TABLE "Proposal" DROP CONSTRAINT "Proposal_approvedById_fkey";

-- DropForeignKey
ALTER TABLE "Proposal" DROP CONSTRAINT "Proposal_clientId_fkey";

-- DropForeignKey
ALTER TABLE "Proposal" DROP CONSTRAINT "Proposal_convertedProjectId_fkey";

-- DropForeignKey
ALTER TABLE "Proposal" DROP CONSTRAINT "Proposal_leadId_fkey";

-- DropForeignKey
ALTER TABLE "Proposal" DROP CONSTRAINT "Proposal_preparedById_fkey";

-- DropForeignKey
ALTER TABLE "Proposal" DROP CONSTRAINT "Proposal_rejectionReasonItemId_fkey";

-- DropForeignKey
ALTER TABLE "ProposalAttachment" DROP CONSTRAINT "ProposalAttachment_proposalId_fkey";

-- DropForeignKey
ALTER TABLE "ProposalFinancial" DROP CONSTRAINT "ProposalFinancial_proposalId_fkey";

-- DropForeignKey
ALTER TABLE "ProposalLine" DROP CONSTRAINT "ProposalLine_catalogItemId_fkey";

-- DropForeignKey
ALTER TABLE "ProposalLine" DROP CONSTRAINT "ProposalLine_financialId_fkey";

-- DropForeignKey
ALTER TABLE "ProposalTechnical" DROP CONSTRAINT "ProposalTechnical_proposalId_fkey";

-- DropForeignKey
ALTER TABLE "ProposalTechnicalItem" DROP CONSTRAINT "ProposalTechnicalItem_itemId_fkey";

-- DropForeignKey
ALTER TABLE "ProposalTechnicalItem" DROP CONSTRAINT "ProposalTechnicalItem_technicalId_fkey";

-- DropForeignKey
ALTER TABLE "Staff" DROP CONSTRAINT "Staff_userId_fkey";

-- DropForeignKey
ALTER TABLE "StaffAllocation" DROP CONSTRAINT "StaffAllocation_projectId_fkey";

-- DropForeignKey
ALTER TABLE "StaffAllocation" DROP CONSTRAINT "StaffAllocation_staffId_fkey";

-- DropForeignKey
ALTER TABLE "StaffAttendanceSheet" DROP CONSTRAINT "StaffAttendanceSheet_staffId_fkey";

-- DropForeignKey
ALTER TABLE "StaffAttendanceSheet" DROP CONSTRAINT "StaffAttendanceSheet_uploadedById_fkey";

-- DropForeignKey
ALTER TABLE "SupplierPayment" DROP CONSTRAINT "SupplierPayment_projectId_fkey";

-- DropForeignKey
ALTER TABLE "SupplierPayment" DROP CONSTRAINT "SupplierPayment_supplierId_fkey";

-- DropForeignKey
ALTER TABLE "Task" DROP CONSTRAINT "Task_assigneeId_fkey";

-- DropForeignKey
ALTER TABLE "TeamMember" DROP CONSTRAINT "TeamMember_staffId_fkey";

-- DropForeignKey
ALTER TABLE "TeamMember" DROP CONSTRAINT "TeamMember_teamId_fkey";

-- DropForeignKey
ALTER TABLE "UserPermission" DROP CONSTRAINT "UserPermission_userId_fkey";

-- DropTable
DROP TABLE "Attendance";

-- DropTable
DROP TABLE "BundleItem";

-- DropTable
DROP TABLE "CatalogItem";

-- DropTable
DROP TABLE "ChecklistTemplate";

-- DropTable
DROP TABLE "ChecklistTemplateItem";

-- DropTable
DROP TABLE "Client";

-- DropTable
DROP TABLE "ClientPayment";

-- DropTable
DROP TABLE "ClientTag";

-- DropTable
DROP TABLE "CommunicationLog";

-- DropTable
DROP TABLE "CompanySettings";

-- DropTable
DROP TABLE "DynamicForm";

-- DropTable
DROP TABLE "EquipmentAllocation";

-- DropTable
DROP TABLE "FinancialEntry";

-- DropTable
DROP TABLE "FinancialEntryAttachment";

-- DropTable
DROP TABLE "FormResponse";

-- DropTable
DROP TABLE "FutureBriefing";

-- DropTable
DROP TABLE "ImportantDate";

-- DropTable
DROP TABLE "Invoice";

-- DropTable
DROP TABLE "Lead";

-- DropTable
DROP TABLE "LeadAttachment";

-- DropTable
DROP TABLE "LeadCondition";

-- DropTable
DROP TABLE "LeadRequirementItem";

-- DropTable
DROP TABLE "PhotoProof";

-- DropTable
DROP TABLE "Project";

-- DropTable
DROP TABLE "ProjectDocument";

-- DropTable
DROP TABLE "ProjectStatusHistory";

-- DropTable
DROP TABLE "ProjectTag";

-- DropTable
DROP TABLE "ProjectTeam";

-- DropTable
DROP TABLE "Proposal";

-- DropTable
DROP TABLE "ProposalAttachment";

-- DropTable
DROP TABLE "ProposalFinancial";

-- DropTable
DROP TABLE "ProposalLine";

-- DropTable
DROP TABLE "ProposalTechnical";

-- DropTable
DROP TABLE "ProposalTechnicalItem";

-- DropTable
DROP TABLE "SettingListItem";

-- DropTable
DROP TABLE "Staff";

-- DropTable
DROP TABLE "StaffAllocation";

-- DropTable
DROP TABLE "StaffAttendanceSheet";

-- DropTable
DROP TABLE "Supplier";

-- DropTable
DROP TABLE "SupplierPayment";

-- DropTable
DROP TABLE "Tag";

-- DropTable
DROP TABLE "Task";

-- DropTable
DROP TABLE "Team";

-- DropTable
DROP TABLE "TeamMember";

-- DropTable
DROP TABLE "UserPermission";

-- DropEnum
DROP TYPE "AttendanceStatus";

-- DropEnum
DROP TYPE "CatalogItemOwnership";

-- DropEnum
DROP TYPE "CatalogItemType";

-- DropEnum
DROP TYPE "ClientKind";

-- DropEnum
DROP TYPE "CommunicationChannel";

-- DropEnum
DROP TYPE "ExternalSubcategory";

-- DropEnum
DROP TYPE "FinancialEntryStatus";

-- DropEnum
DROP TYPE "InvoiceDocType";

-- DropEnum
DROP TYPE "LeadSource";

-- DropEnum
DROP TYPE "LeadStatus";

-- DropEnum
DROP TYPE "LeadTemperature";

-- DropEnum
DROP TYPE "PaymentTermType";

-- DropEnum
DROP TYPE "PermissionLevel";

-- DropEnum
DROP TYPE "PermissionSection";

-- DropEnum
DROP TYPE "Priority";

-- DropEnum
DROP TYPE "ProjectLifecycleStatus";

-- DropEnum
DROP TYPE "ProposalSectionStatus";

-- DropEnum
DROP TYPE "ProposalStatus";

-- DropEnum
DROP TYPE "StaffEmploymentType";

-- DropEnum
DROP TYPE "SupplyStatus";

-- DropEnum
DROP TYPE "TaskContextType";

-- DropEnum
DROP TYPE "TaskStatus";

