/*
  Warnings:

  - The values [SALE] on the enum `MovementReason` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the `Sale` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `SaleItem` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "MovementReason_new" AS ENUM ('PURCHASE', 'TRANSFER', 'RESERVATION_OUT', 'RESERVATION_RETURN', 'ADJUSTMENT', 'DAMAGE', 'LOSS');
ALTER TABLE "Movement" ALTER COLUMN "reason" TYPE "MovementReason_new" USING ("reason"::text::"MovementReason_new");
ALTER TYPE "MovementReason" RENAME TO "MovementReason_old";
ALTER TYPE "MovementReason_new" RENAME TO "MovementReason";
DROP TYPE "MovementReason_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "Sale" DROP CONSTRAINT "Sale_locationId_fkey";

-- DropForeignKey
ALTER TABLE "SaleItem" DROP CONSTRAINT "SaleItem_itemId_fkey";

-- DropForeignKey
ALTER TABLE "SaleItem" DROP CONSTRAINT "SaleItem_saleId_fkey";

-- DropTable
DROP TABLE "Sale";

-- DropTable
DROP TABLE "SaleItem";
