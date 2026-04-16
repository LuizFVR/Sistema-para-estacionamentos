-- Separate badge identification role from user permission role.
-- Existing badge roles (coordenador/porteiro) are migrated to a neutral hospital identification value.

CREATE TYPE "public"."BadgeRole" AS ENUM (
  'medico',
  'anestesista',
  'enfermagem',
  'fisioterapeuta',
  'recepcao',
  'equipe_limpeza',
  'equipe_manutencao',
  'ti'
);

ALTER TABLE "public"."Badge"
  ADD COLUMN "role_new" "public"."BadgeRole";

UPDATE "public"."Badge"
SET "role_new" =
  CASE
    WHEN "role"::text IN ('coordenador', 'porteiro') THEN 'recepcao'::"public"."BadgeRole"
    ELSE 'recepcao'::"public"."BadgeRole"
  END;

ALTER TABLE "public"."Badge"
  ALTER COLUMN "role_new" SET NOT NULL;

ALTER TABLE "public"."Badge"
  DROP COLUMN "role";

ALTER TABLE "public"."Badge"
  RENAME COLUMN "role_new" TO "role";
