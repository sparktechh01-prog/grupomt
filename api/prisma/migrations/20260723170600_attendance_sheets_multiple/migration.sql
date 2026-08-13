-- DropIndex
DROP INDEX IF EXISTS "StaffAttendanceSheet_staffId_year_month_key";

-- CreateIndex
CREATE INDEX "StaffAttendanceSheet_staffId_year_month_idx" ON "StaffAttendanceSheet"("staffId", "year", "month");
