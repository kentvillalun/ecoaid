-- DropForeignKey
ALTER TABLE "LeaderboardAwardWinner" DROP CONSTRAINT "LeaderboardAwardWinner_awardId_fkey";

-- AddForeignKey
ALTER TABLE "LeaderboardAwardWinner" ADD CONSTRAINT "LeaderboardAwardWinner_awardId_fkey" FOREIGN KEY ("awardId") REFERENCES "LeaderboardAward"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
