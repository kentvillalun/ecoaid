"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Page } from "@/components/layout/Page";
import { PageContent } from "@/components/layout/PageContent";
import { ResidentHeader } from "@/components/navigation/ResidentHeader";
import { Spinner } from "@/components/ui/Spinner";
import { AwardRankingView } from "@/components/leaderboard/AwardRankingView";
import { useFetch } from "@/hooks/useFetch";

export default function ResidentAwardRankingsPage() {
  const router = useRouter();
  const { data: userData } = useFetch({ url: "/api/resident/me" });
  const { data: themeData } = useFetch({ url: "/api/settings/theme/resident" });

  // same guards as the Standings page
  useEffect(() => {
    if (themeData && !themeData.modules?.hasLeaderboard) router.push("/home");
  }, [themeData, router]);

  return (
    <Page className="bg-bg! overflow-hidden">
      <ResidentHeader title={"Award Rankings"} className="shadow-none! bg-bg!" />
      <PageContent className="md:pl-3! gap-3! md:mt-16!">
        {!userData ? (
          <Spinner />
        ) : !userData.user?.isVerified ? (
          <p className="text-center text-xs text-text-primary py-6">
            Ask your barangay to verify your account to see the standings
          </p>
        ) : (
          <Suspense fallback={<Spinner />}>
            <AwardRankingView url="/api/leaderboard/awards/residents" />
          </Suspense>
        )}
      </PageContent>
    </Page>
  );
}
