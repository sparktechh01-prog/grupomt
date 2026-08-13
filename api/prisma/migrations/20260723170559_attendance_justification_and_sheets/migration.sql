-- AlterTable
ALTER TABLE "Attendance" ADD COLUMN     "justificationDocName" TEXT,
ADD COLUMN     "justificationDocUrl" TEXT;

-- CreateTable
CREATE TABLE "StaffAttendanceSheet" (
    "id" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffAttendanceSheet_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StaffAttendanceSheet_staffId_year_month_key" ON "StaffAttendanceSheet"("staffId", "year", "month");

-- AddForeignKey
ALTER TABLE "StaffAttendanceSheet" ADD CONSTRAINT "StaffAttendanceSheet_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffAttendanceSheet" ADD CONSTRAINT "StaffAttendanceSheet_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
