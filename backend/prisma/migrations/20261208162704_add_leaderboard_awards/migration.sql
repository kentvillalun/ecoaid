-- CreateTable
CREATE TABLE "LeaderboardAward" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "barangayId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "prize" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeaderboardAward_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeaderboardAwardMaterial" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "awardId" UUID NOT NULL,
    "materialId" UUID NOT NULL,
    "pointValue" DOUBLE PRECISION,

    CONSTRAINT "LeaderboardAwardMaterial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeaderboardAwardWinner" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "awardId" UUID NOT NULL,
    "residentId" UUID,
    "residentName" TEXT,
    "score" DOUBLE PRECISION,
    "prize" TEXT,
    "reason" TEXT,
    "performedBy" TEXT NOT NULL,
    "performedByRole" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeaderboardAwardWinner_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LeaderboardAward_barangayId_idx" ON "LeaderboardAward"("barangayId");

-- CreateIndex
CREATE UNIQUE INDEX "LeaderboardAwardMaterial_awardId_materialId_key" ON "LeaderboardAwardMaterial"("awardId", "materialId");

-- CreateIndex
CREATE INDEX "LeaderboardAwardWinner_awardId_idx" ON "LeaderboardAwardWinner"("awardId");

-- AddForeignKey
ALTER TABLE "LeaderboardAward" ADD CONSTRAINT "LeaderboardAward_barangayId_fkey" FOREIGN KEY ("barangayId") REFERENCES "Barangay"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderboardAwardMaterial" ADD CONSTRAINT "LeaderboardAwardMaterial_awardId_fkey" FOREIGN KEY ("awardId") REFERENCES "LeaderboardAward"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderboardAwardMaterial" ADD CONSTRAINT "LeaderboardAwardMaterial_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "Material"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderboardAwardWinner" ADD CONSTRAINT "LeaderboardAwardWinner_awardId_fkey" FOREIGN KEY ("awardId") REFERENCES "LeaderboardAward"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderboardAwardWinner" ADD CONSTRAINT "LeaderboardAwardWinner_residentId_fkey" FOREIGN KEY ("residentId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
