-- CreateEnum
CREATE TYPE "AuthEventType" AS ENUM ('LOGIN_ATTEMPT', 'LOGIN_SUCCESS', 'LOGIN_FAILURE');

-- CreateEnum
CREATE TYPE "AuthResult" AS ENUM ('SUCCESS', 'FAILURE');

-- CreateEnum
CREATE TYPE "AlertType" AS ENUM ('FAILED_BURST_IP', 'PASSWORD_SPRAY', 'IMPOSSIBLE_TRAVEL');

-- CreateEnum
CREATE TYPE "AlertStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'RESOLVED');

-- CreateEnum
CREATE TYPE "AlertSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateTable
CREATE TABLE "AuthEvent" (
    "id" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "ingestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "eventType" "AuthEventType" NOT NULL,
    "result" "AuthResult" NOT NULL,
    "userIdentifier" TEXT NOT NULL,
    "userIdNormalized" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL,
    "country" TEXT,
    "region" TEXT,
    "city" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "userAgent" TEXT,
    "failureReason" TEXT,
    "sourceApp" TEXT,
    "rawMetadata" JSONB,

    CONSTRAINT "AuthEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserBaseline" (
    "id" TEXT NOT NULL,
    "userIdentifier" TEXT NOT NULL,
    "lastSuccessfulLoginAt" TIMESTAMP(3),
    "lastSuccessfulIp" TEXT,
    "lastSuccessfulLocation" TEXT,
    "lastSuccessfulLat" DOUBLE PRECISION,
    "lastSuccessfulLong" DOUBLE PRECISION,
    "knownLocations" TEXT[],
    "lastSuccessfulUserAgents" TEXT[],
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserBaseline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userIdentifier" TEXT,
    "alertType" "AlertType" NOT NULL,
    "severity" "AlertSeverity" NOT NULL,
    "status" "AlertStatus" NOT NULL DEFAULT 'PENDING',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "ipAddress" TEXT,
    "evidence" JSONB NOT NULL,
    "dedupeKey" TEXT NOT NULL,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "windowEnd" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Alert_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AuthEvent_ipAddress_occurredAt_idx" ON "AuthEvent"("ipAddress", "occurredAt");

-- CreateIndex
CREATE INDEX "AuthEvent_userIdNormalized_occurredAt_idx" ON "AuthEvent"("userIdNormalized", "occurredAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserBaseline_userIdentifier_key" ON "UserBaseline"("userIdentifier");

-- CreateIndex
CREATE UNIQUE INDEX "Alert_dedupeKey_key" ON "Alert"("dedupeKey");

-- CreateIndex
CREATE INDEX "Alert_severity_createdAt_idx" ON "Alert"("severity", "createdAt");

-- CreateIndex
CREATE INDEX "Alert_alertType_createdAt_idx" ON "Alert"("alertType", "createdAt");

-- CreateIndex
CREATE INDEX "Alert_status_createdAt_idx" ON "Alert"("status", "createdAt");
