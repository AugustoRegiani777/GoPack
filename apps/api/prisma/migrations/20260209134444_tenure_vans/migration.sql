-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TenureType" ADD VALUE 'GOFURGO_VAN01';
ALTER TYPE "TenureType" ADD VALUE 'GOFURGO_VAN02';
ALTER TYPE "TenureType" ADD VALUE 'GOFURGO_VAN03';
ALTER TYPE "TenureType" ADD VALUE 'GOFURGO_VAN04';
ALTER TYPE "TenureType" ADD VALUE 'GOFURGO_VAN05';
