"use client";

import { Suspense } from "react";
import { TrophyIcon } from "@heroicons/react/24/outline";
import { Page } from "@/components/layout/Page";
import { PageContent } from "@/components/layout/PageContent";
import { BarangayTopBar } from "@/components/navigation/BarangayTopBar";
import { DetailHeader } from "@/components/ui/DetailHeader";
import { Spinner } from "@/components/ui/Spinner";
import { AwardRankingView } from "@/components/leaderboard/AwardRankingView";

export default function AwardRankingsPage() {
  return (
    <Page className="bg-bg!">
      <BarangayTopBar title="Award Rankings" />
      <PageContent className="md:pl-70! md:p-6 md:gap-5">
        <DetailHeader
          icon={<TrophyIcon className="w-6 stroke-accent" />}
          title="Award Rankings"
          subtitle="Full ranking of each award"
        />
        {/* useSearchParams needs a Suspense boundary to build */}
        <Suspense fallback={<Spinner className="pt-0!"/>}>
          <AwardRankingView url="/api/leaderboard/awards" searchable />
        </Suspense>
      </PageContent>
    </Page>
  );
}
