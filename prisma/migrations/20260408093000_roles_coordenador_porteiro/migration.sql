-- Migrate UserRole enum to only: coordenador, porteiro
-- Mapping strategy:
--   diretoria/coordenador -> coordenador
--   funcionario/medico/enfermeiro/tecnico -> porteiro

ALTER TYPE "public"."UserRole" RENAME TO "UserRole_old";

CREATE TYPE "public"."UserRole" AS ENUM ('coordenador', 'porteiro');

ALTER TABLE "public"."User"
  ALTER COLUMN "role" TYPE "public"."UserRole"
  USING (
    CASE
      WHEN "role"::text IN ('diretoria', 'coordenador') THEN 'coordenador'::"public"."UserRole"
      ELSE 'porteiro'::"public"."UserRole"
    END
  );

ALTER TABLE "public"."Badge"
  ALTER COLUMN "role" TYPE "public"."UserRole"
  USING (
    CASE
      WHEN "role"::text IN ('diretoria', 'coordenador') THEN 'coordenador'::"public"."UserRole"
      ELSE 'porteiro'::"public"."UserRole"
    END
  );

DROP TYPE "public"."UserRole_old";
