-- CreateEnum
CREATE TYPE "SmsKind" AS ENUM ('REWARD', 'ANNOUNCEMENT');

-- CreateTable
CREATE TABLE "SmsBroadcast" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "barangayId" UUID NOT NULL,
    "kind" "SmsKind" NOT NULL,
    "targetId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "recipientCount" INTEGER NOT NULL,
    "sentCount" INTEGER NOT NULL DEFAULT 0,
    "failedCount" INTEGER NOT NULL DEFAULT 0,
    "finishedAt" TIMESTAMP(3),
    "performedBy" TEXT NOT NULL,
    "performedByRole" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SmsBroadcast_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SmsBroadcast_barangayId_createdAt_idx" ON "SmsBroadcast"("barangayId", "createdAt");

-- AddForeignKey
ALTER TABLE "SmsBroadcast" ADD CONSTRAINT "SmsBroadcast_barangayId_fkey" FOREIGN KEY ("barangayId") REFERENCES "Barangay"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
