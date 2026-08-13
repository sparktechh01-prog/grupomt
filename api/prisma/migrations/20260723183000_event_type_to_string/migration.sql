-- AlterTable: EventType enum -> free text (SettingListItem EVENT_TYPE), like ORDER_CATEGORY
ALTER TABLE "Lead" ALTER COLUMN "eventType" TYPE TEXT USING ("eventType"::text);

DROP TYPE IF EXISTS "EventType";
