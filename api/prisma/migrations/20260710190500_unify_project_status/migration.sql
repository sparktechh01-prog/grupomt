-- Unifica o estado do projecto num único campo (lifecycleStatus), visível
-- tanto no admin como no Portal do Cliente. Substitui os antigos estados
-- Interno (internalStatus) e Externo (externalStatus).

-- 1. Novo enum com a sequência completa de estados.
CREATE TYPE "ProjectLifecycleStatus_new" AS ENUM ('PLANNED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- 2. Passa a coluna para TEXT para poder reatribuir valores livremente.
ALTER TABLE "Project" ALTER COLUMN "lifecycleStatus" DROP DEFAULT;
ALTER TABLE "Project" ALTER COLUMN "lifecycleStatus" TYPE TEXT USING "lifecycleStatus"::TEXT;

-- 3. Backfill: ACTIVE -> IN_PROGRESS; projectos já PLANNED com o antigo
--    externalStatus = VALIDATED avançam para CONFIRMED.
UPDATE "Project" SET "lifecycleStatus" = 'IN_PROGRESS' WHERE "lifecycleStatus" = 'ACTIVE';
UPDATE "Project" SET "lifecycleStatus" = 'CONFIRMED' WHERE "lifecycleStatus" = 'PLANNED' AND "externalStatus" = 'VALIDATED';

-- 4. Aplica o novo enum à coluna.
ALTER TABLE "Project" ALTER COLUMN "lifecycleStatus" TYPE "ProjectLifecycleStatus_new" USING "lifecycleStatus"::"ProjectLifecycleStatus_new";
ALTER TABLE "Project" ALTER COLUMN "lifecycleStatus" SET DEFAULT 'PLANNED';

DROP TYPE "ProjectLifecycleStatus";
ALTER TYPE "ProjectLifecycleStatus_new" RENAME TO "ProjectLifecycleStatus";

-- 5. Remove os antigos estados Interno/Externo.
ALTER TABLE "Project" DROP COLUMN "internalStatus";
ALTER TABLE "Project" DROP COLUMN "externalStatus";
DROP TYPE "ProjectInternalStatus";
DROP TYPE "ProjectExternalStatus";
