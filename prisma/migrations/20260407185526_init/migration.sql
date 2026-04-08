-- CreateEnum
CREATE TYPE "public"."UserRole" AS ENUM ('diretoria', 'coordenador', 'funcionario', 'medico', 'enfermeiro', 'tecnico');

-- CreateEnum
CREATE TYPE "public"."VehicleType" AS ENUM ('carro', 'moto', 'van');

-- CreateEnum
CREATE TYPE "public"."MovementType" AS ENUM ('entrada', 'saida');

-- CreateTable
CREATE TABLE "public"."User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "role" "public"."UserRole" NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Badge" (
    "id" TEXT NOT NULL,
    "matricula" TEXT NOT NULL,
    "cpf" TEXT NOT NULL,
    "accessCode" TEXT NOT NULL,
    "ownerName" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "role" "public"."UserRole" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Badge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AuthorizedVehicle" (
    "id" TEXT NOT NULL,
    "badgeId" TEXT NOT NULL,
    "vehicleType" "public"."VehicleType" NOT NULL,
    "model" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "plate" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuthorizedVehicle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ParkingSpot" (
    "id" INTEGER NOT NULL,
    "isOccupied" BOOLEAN NOT NULL DEFAULT false,
    "vehiclePlate" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ParkingSpot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ParkingMovement" (
    "id" TEXT NOT NULL,
    "movementType" "public"."MovementType" NOT NULL,
    "badgeId" TEXT NOT NULL,
    "vehiclePlate" TEXT NOT NULL,
    "vehicleType" "public"."VehicleType" NOT NULL,
    "vehicleModel" TEXT,
    "vehicleColor" TEXT,
    "spotId" INTEGER,
    "happenedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "performedBy" TEXT,

    CONSTRAINT "ParkingMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AuditLog" (
    "id" TEXT NOT NULL,
    "actorUserId" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "details" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "public"."User"("username");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "public"."User"("role");

-- CreateIndex
CREATE UNIQUE INDEX "Badge_matricula_key" ON "public"."Badge"("matricula");

-- CreateIndex
CREATE UNIQUE INDEX "Badge_cpf_key" ON "public"."Badge"("cpf");

-- CreateIndex
CREATE UNIQUE INDEX "Badge_accessCode_key" ON "public"."Badge"("accessCode");

-- CreateIndex
CREATE UNIQUE INDEX "AuthorizedVehicle_plate_key" ON "public"."AuthorizedVehicle"("plate");

-- CreateIndex
CREATE INDEX "AuthorizedVehicle_badgeId_idx" ON "public"."AuthorizedVehicle"("badgeId");

-- CreateIndex
CREATE INDEX "ParkingMovement_badgeId_idx" ON "public"."ParkingMovement"("badgeId");

-- CreateIndex
CREATE INDEX "ParkingMovement_vehiclePlate_idx" ON "public"."ParkingMovement"("vehiclePlate");

-- CreateIndex
CREATE INDEX "ParkingMovement_happenedAt_idx" ON "public"."ParkingMovement"("happenedAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorUserId_idx" ON "public"."AuditLog"("actorUserId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "public"."AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "public"."AuthorizedVehicle" ADD CONSTRAINT "AuthorizedVehicle_badgeId_fkey" FOREIGN KEY ("badgeId") REFERENCES "public"."Badge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ParkingMovement" ADD CONSTRAINT "ParkingMovement_badgeId_fkey" FOREIGN KEY ("badgeId") REFERENCES "public"."Badge"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ParkingMovement" ADD CONSTRAINT "ParkingMovement_spotId_fkey" FOREIGN KEY ("spotId") REFERENCES "public"."ParkingSpot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."AuditLog" ADD CONSTRAINT "AuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
