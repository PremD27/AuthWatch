/*
  Warnings:

  - The values [LOGIN_ATTEMPT] on the enum `AuthEventType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "AuthEventType_new" AS ENUM ('LOGIN_SUCCESS', 'LOGIN_FAILURE');
ALTER TABLE "AuthEvent" ALTER COLUMN "eventType" TYPE "AuthEventType_new" USING ("eventType"::text::"AuthEventType_new");
ALTER TYPE "AuthEventType" RENAME TO "AuthEventType_old";
ALTER TYPE "AuthEventType_new" RENAME TO "AuthEventType";
DROP TYPE "public"."AuthEventType_old";
COMMIT;
