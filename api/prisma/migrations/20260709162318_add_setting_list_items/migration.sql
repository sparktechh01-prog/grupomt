-- CreateTable
CREATE TABLE "SettingListItem" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SettingListItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SettingListItem_category_idx" ON "SettingListItem"("category");

-- CreateIndex
CREATE UNIQUE INDEX "SettingListItem_category_label_key" ON "SettingListItem"("category", "label");
