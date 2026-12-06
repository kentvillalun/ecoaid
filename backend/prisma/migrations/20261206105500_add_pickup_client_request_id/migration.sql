-- AlterTable
ALTER TABLE "PickupRequests" ADD COLUMN     "clientRequestId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "PickupRequests_userId_clientRequestId_key" ON "PickupRequests"("userId", "clientRequestId");
