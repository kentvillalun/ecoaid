"use client";

import { formatQty } from "@/lib/formatQty";
import Image from "next/image";
import {
  ChevronUpDownIcon,
  GiftIcon,
  TrophyIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";
import { PageContent } from "@/components/layout/PageContent.jsx";
import { Page } from "@/components/layout/Page.jsx";
import { Card } from "@/components/ui/Card";
import { useFetch } from "@/hooks/useFetch";
import { useEffect, useState } from "react";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import {
  CheckBadgeIcon,
  ArrowPathIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { MaterialTag } from "@/components/ui/MaterialTag";
import { Error } from "@/components/ui/Error";
import { Empty } from "@/components/ui/Empty";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { NotificationBell } from "@/components/navigation/NotificationBell";
import { ResidentRequestCard } from "@/components/requests/ResidentRequestCard";
import { LogoWithName } from "@/components/branding/LogoWithName";
import {
  ResidentPointsPicker,
  formatProgramPoints,
} from "@/components/redemption/ResidentPointsPicker";
import { PlayIcon } from "@heroicons/react/24/solid";
import {
  HOW_IT_WORKS_VIDEO_LENGTH,
  HowItWorksVideoOverlay,
  howItWorksThumbnail,
} from "@/components/tutorial/HowItWorksVideo";

// remembers, on this device, which program's points the resident wants to see
const PINNED_PROGRAM_KEY = "homePointsProgramId";

export default function HomePage() {
  const [refetchCount, setRefetchCount] = useState(0);
  const url = `/api/resident/me`;
  const { isLoading, data, isError } = useFetch({ url, refetchCount });
  const router = useRouter();

  const [requestsRefetchCount, setRequestsRefetchCount] = useState(0);
  const requestsUrl = `/api/pickup-requests/my-requests?limit=3`;
  const {
    isLoading: requestLoading,
    isError: requestError,
    data: requestData,
  } = useFetch({ url: requestsUrl, refetchCount: requestsRefetchCount });
  const { data: barangayThemeData } = useFetch({
    url: "/api/settings/theme/resident",
  });



  const handleRefetchCount = () => setRequestsRefetchCount((prev) => prev + 1);

  const [leaderboardRefetchCount, setLeaderboardRefetchCount] = useState(0);
  const leaderboardUrl = `/api/leaderboard/residents`;
  const {
    isLoading: leaderboardLoading,
    isError: leaderboardError,
    data: leaderboardData,
  } = useFetch({ url: leaderboardUrl, refetchCount: leaderboardRefetchCount });

  const myStanding = leaderboardData?.weightLeaderboard?.find(
    (r) => r.userId === leaderboardData?.currentUserId,
  );

  // points only apply to a verified resident (the same lock as the Programs
  // page) of a barangay that has redemption turned on; anyone else never sends
  // the request and sees no points at all
  const canSeePoints =
    data?.user?.isVerified &&
    barangayThemeData?.modules?.hasRedemptionManagement;

  const { data: pointsData, isError: pointsError } = useFetch({
    url: canSeePoints ? "/api/redemption/residents/me/points" : null,
  });

  // still waiting for the answer (also true on the first render, before the
  // request has started), so the card can hold the space with a skeleton
  const isPointsPending = canSeePoints && !pointsData && !pointsError;

  const [pinnedProgramId, setPinnedProgramId] = useState(() => {
    try {
      return localStorage.getItem(PINNED_PROGRAM_KEY);
    } catch {
      return null;
    }
  });
  const [isPointsPickerOpen, setIsPointsPickerOpen] = useState(false);

  const myPrograms = pointsData?.enabled ? pointsData.programs : [];
  // their pick if it still exists, otherwise the program used most recently
  const shownProgram =
    myPrograms.find((p) => p.id === pinnedProgramId) ?? myPrograms[0];

  const handleSelectProgram = (programId) => {
    setPinnedProgramId(programId);
    try {
      localStorage.setItem(PINNED_PROGRAM_KEY, programId);
    } catch {}
    setIsPointsPickerOpen(false);
  };

  // the points tile opens the picker; with a single program there is nothing
  // to pick, so it goes straight to the programs page
  const handlePointsTileClick = () => {
    if (myPrograms.length > 1) setIsPointsPickerOpen(true);
    else router.push("/programs");
  };

  // the "How EcoAid works" video card; a new key so residents who closed the
  // old FAQ banner still see the video once
  const [showBanner, setShowBanner] = useState(false);
  const [isVideoOpen, setIsVideoOpen] = useState(false);

  useEffect(() => {
    setShowBanner(!localStorage.getItem("dismissedHowItWorksVideo"));
  }, []);

  const handleDismiss = () => {
    localStorage.setItem("dismissedHowItWorksVideo", "true");
    setShowBanner(false);
  };

  return (
    <Page className="bg-bg!">
      <header className="flex flex-row items-start justify-between min-w-full max-h-18.75 bg-bg fixed top-0 p-5 pl-0 z-50">
        <div className="flex flex-row justify-between min-w-full items-center pl-5">
          <LogoWithName nameSize="text-4xl" logoSize="max-w-8.5" />

          <NotificationBell />
        </div>
      </header>

      <PageContent className="md:pl-3! gap-3!">
        {/* Greetings */}
        <div className="flex flex-col items-start">
          {isLoading ? (
            <div>
              <Skeleton width={50} />
              <Skeleton width={300} />
            </div>
          ) : isError ? (
            <div className="">
              <p className="font-bold text-xl text-text-primary"> Hi 👋</p>
              <p className="text-sm">
                Contribute your recyclables to your local barangay
              </p>
            </div>
          ) : (
            <div className="">
              <p className="font-bold text-xl text-text-primary">
                {" "}
                Hi, {data?.user?.firstName} 👋
              </p>
              <p className="text-sm">
                {data?.user?.barangay}, {data?.user?.municipality},{" "}
                {data?.user?.province}
              </p>
            </div>
          )}
        </div>

        {/* Verification warning banner */}
        {!isLoading && !data?.user?.isVerified && (
          <Card
            customBorder="0.5px solid var(--color-border)"
            className="shadow-none! flex flex-row items-center gap-3"
          >
            <CheckBadgeIcon className="w-6 stroke-accent shrink-0" />
            <div>
              <p className="text-sm text-dark font-medium">
                Your account isn't verified yet
              </p>
              <p className="text-xs text-text-primary">
                Ask your barangay to verify your account to unlock full access
              </p>
            </div>
          </Card>
        )}

        {/* How EcoAid works video */}
        <AnimatePresence>
          {showBanner && (
            <motion.div
              initial={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Card
                customBorder="0.5px solid var(--color-border)"
                className="shadow-none! flex flex-row items-center gap-3 p-3! hover:cursor-pointer"
                handleClick={() => setIsVideoOpen(true)}
              >
                <div className="relative w-28 shrink-0 aspect-video rounded-lg overflow-hidden bg-black">
                  <Image
                    src={howItWorksThumbnail}
                    alt="How EcoAid works"
                    fill
                    sizes="112px"
                    className="object-cover"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                    <span className="w-8 h-8 rounded-full gradient-button flex items-center justify-center">
                      <PlayIcon className="w-4 fill-white ml-0.5" />
                    </span>
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-dark font-medium">
                    New to EcoAid? Watch how it works
                  </p>
                  <p className="text-xs text-text-primary">
                    A {HOW_IT_WORKS_VIDEO_LENGTH} tour of the app
                  </p>
                </div>
                <button
                  className="self-start"
                  aria-label="Dismiss"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDismiss();
                  }}
                >
                  <XMarkIcon className="w-5 stroke-gray-600" />
                </button>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
        <HowItWorksVideoOverlay
          isOpen={isVideoOpen}
          onClose={() => setIsVideoOpen(false)}
        />

        {/* Contribution card */}
        <Card
          customBorder="0.5px solid var(--color-border)"
          className={`shadow-none! gradient-card relative flex flex-col gap-2 items-start p-4! overflow-clip ${barangayThemeData?.modules?.hasLeaderboard ? "min-h-44" : "min-h-30"}`}
        >
          <div className="absolute w-30 md:w-35 md:h-35 bg-accent/60 rounded-full h-30 -right-8 -top-8 md:-top-10 md:-right-10"></div>
          <div className="absolute w-25 md:w-35 md:h-35 bg-accent/50 rounded-full h-25 right-18 -bottom-12 md:right-45 md:-bottom-16"></div>
          {/* Left: contribution. Right: the chosen program's points, same
              two-stat layout as the barangay dashboard's top card */}
          <div className="flex flex-row w-full items-start justify-between gap-3 z-40">
            <div className="flex flex-col gap-1 items-start justify-start">
              <p className="text-xs text-[rgba(255,255,255,0.6)] font-medium uppercase">
                Your Contribution
              </p>
              <p
                className={`text-white font-bold md:text-5xl ${shownProgram || isPointsPending ? "text-3xl" : "text-4xl"}`}
              >
                {!data?.user?.isVerified ? (
                  0
                ) : leaderboardLoading ? (
                  <Skeleton
                    width={90}
                    baseColor="#ffffff33"
                    highlightColor="#ffffff55"
                  />
                ) : leaderboardError ? (
                  "—"
                ) : (
                  `${formatQty(myStanding?.total, "kg")} kg`
                )}
              </p>
              <p className="text-xs text-[rgba(255,255,255,0.6)]">
                Community contribution
              </p>
            </div>

            {isPointsPending && (
              <div className="flex flex-col gap-1 items-end justify-start">
                <Skeleton
                  width={70}
                  height={12}
                  baseColor="#ffffff33"
                  highlightColor="#ffffff55"
                />
                <Skeleton
                  width={90}
                  height={30}
                  baseColor="#ffffff33"
                  highlightColor="#ffffff55"
                />
                <Skeleton
                  width={80}
                  height={12}
                  baseColor="#ffffff33"
                  highlightColor="#ffffff55"
                />
              </div>
            )}

            {shownProgram && (
              <button
                type="button"
                className="flex flex-col gap-1 items-end justify-start min-w-0 hover:cursor-pointer"
                onClick={handlePointsTileClick}
              >
                <p className="text-xs text-[rgba(255,255,255,0.6)] font-medium uppercase text-end truncate max-w-32">
                  {shownProgram.name}
                </p>
                <p className="text-white font-bold text-3xl md:text-5xl text-nowrap">
                  {formatProgramPoints(shownProgram)}
                </p>
                <p className="text-xs text-[rgba(255,255,255,0.6)] text-end text-nowrap">
                  {shownProgram.isCashMode
                    ? "Earned in this program"
                    : "Redemption points"}
                </p>
              </button>
            )}
          </div>

          {(barangayThemeData?.modules?.hasLeaderboard || shownProgram) && (
            <div className="flex flex-row items-center justify-between w-full gap-2 z-40">
              {barangayThemeData?.modules?.hasLeaderboard ? (
                <div
                  className="text-xs flex flex-row gap-1 items-center justify-start bg-accent/20 px-3 py-1 rounded-xl"
                  style={{ border: "0.5px solid var(--color-accent)" }}
                >
                  <TrophyIcon className="w-3.5 stroke-accent" />
                  <p className="text-accent font-semibold ">
                    {!data?.user?.isVerified
                      ? "Unranked"
                      : leaderboardLoading
                        ? "Loading..."
                        : leaderboardError || !myStanding
                          ? "Unranked"
                          : `Rank #${myStanding.rank} in your barangay`}
                  </p>
                </div>
              ) : (
                <span />
              )}

              {shownProgram && (
                <button
                  type="button"
                  className="text-xs flex flex-row gap-1 items-center justify-start bg-accent/20 px-3 py-1 rounded-xl hover:cursor-pointer"
                  style={{ border: "0.5px solid var(--color-accent)" }}
                  onClick={handlePointsTileClick}
                >
                  {myPrograms.length > 1 ? (
                    <ChevronUpDownIcon className="w-3.5 stroke-accent" />
                  ) : (
                    <GiftIcon className="w-3.5 stroke-accent" />
                  )}
                  <p className="text-accent font-semibold">
                    {myPrograms.length > 1 ? "Switch program" : "View program"}
                  </p>
                </button>
              )}
            </div>
          )}

          {(barangayThemeData?.modules?.hasLeaderboard || shownProgram) && (
            <div className="flex flex-row items-center justify-between w-full gap-2 z-40">
              
              {barangayThemeData?.modules?.hasLeaderboard ? (
                <button
                  type="button"
                  className="text-xs text-[rgba(255,255,255,0.6)] hover:cursor-pointer"
                  onClick={() => router.push("/standings")}
                >
                  View standings &gt;
                </button>
              ) : (
                <span />
              )}

              {shownProgram && (
                <button
                  type="button"
                  className="text-xs text-[rgba(255,255,255,0.6)] hover:cursor-pointer"
                  onClick={() => router.push("/programs")}
                >
                  View redemption programs &gt;
                </button>
              )}
            </div>
          )}
        </Card>

        <ResidentPointsPicker
          isOpen={isPointsPickerOpen}
          onClose={() => setIsPointsPickerOpen(false)}
          programs={myPrograms}
          selectedId={shownProgram?.id}
          onSelect={handleSelectProgram}
        />

        <div className="grid grid-cols-1 gap-3">
          {/* Accepted materials card */}
          <Link href={"/community"} className="contents">
            <Card className="flex flex-row items-center gap-3 new-border shadow-none! md:flex-row md:items-center md:gap-3">
              {/* <div className="border p-3 border-none rounded-xl items-center bg-accent-light">
                <ArrowPathIcon className="w-6 stroke-accent" />
              </div> */}
              <ArrowPathIcon className="w-6 stroke-accent shrink-0" />
              <div className="text-xs flex flex-col gap-1">
                <p className="capitalize text-sm text-text-primary font-medium">
                  accepted materials
                </p>
                <div className="flex flex-wrap gap-3">
                  <MaterialTag type={"Plastics"} textOnly={true} />
                  <MaterialTag type={"Papers"} textOnly={true} />
                  <MaterialTag type={"Glass"} textOnly={true} />
                  <MaterialTag type={"Metals"} textOnly={true} />
                </div>
              </div>
            </Card>
          </Link>
        </div>

        <div className="flex flex-col gap-2 justify-center">
          <div className="text-base flex flex-row justify-between">
            <p className="font-semibold">Recent Requests</p>
            <Link
              className="flex flex-row text-sm items-center"
              href={"/requests"}
            >
              <p className="font-medium text-accent">View all</p>{" "}
              <ChevronRightIcon className="w-3" />{" "}
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            {requestLoading ? (
              Array.from({ length: 1 }).map((_, index) => (
                <Card
                  className="flex-col! items-start! gap-3 transition-all hover:cursor-pointer hover:-translate-y-0.5 duration-200 ease-in-out new-border shadow-none"
                  key={index}
                >
                  {/* Top row */}
                  <div className="flex flex-row justify-between w-full">
                    <div className="flex flex-col gap-0.5">
                      <Skeleton width={155} />
                      <Skeleton width={160} />
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Skeleton width={85} />
                    </div>
                  </div>

                  {/* Footer row */}
                  <div className="flex flex-row items-end justify-end w-full pt-2 border-t border-gray-100">
                    <Skeleton width={53} />
                  </div>
                </Card>
              ))
            ) : requestError ? (
              <Error
                buttonLabel={"Try again"}
                buttonClassName="py-2! px-6! text-sm!"
                subtext={"We couldn't load your requests"}
                handleRefetchCount={handleRefetchCount}
              />
            ) : requestData?.requests?.length === 0 ? (
              <Empty
                text={"No request yet"}
                subtext={"Tap the camera button to submit your first request"}
              />
            ) : (
              requestData?.requests?.map((r) => (
                <ResidentRequestCard key={r.id} request={r} variant="compact" />
              ))
            )}
          </div>
        </div>
      </PageContent>
    </Page>
  );
}
