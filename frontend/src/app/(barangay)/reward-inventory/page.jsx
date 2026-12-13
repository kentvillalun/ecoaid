"use client";

import { useContext, useState } from "react";
import { Inter } from "next/font/google";
import { Page } from "@/components/layout/Page";
import { PageContent } from "@/components/layout/PageContent";
import { BarangayTopBar } from "@/components/navigation/BarangayTopBar";
import { BarangayHeaderCard } from "@/components/ui/BarangayHeaderCard";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { DropdownFilter } from "@/components/ui/DropdownFilter";
import { Badge } from "@/components/ui/Badge";
import { IconContainer } from "@/components/ui/IconContainer";
import { formatDate } from "@/lib/formatDate";
import { formatFullName } from "@/lib/formatFullName";
import { AddRewardItemModal } from "@/components/reward/AddRewardItemModal";
import { ReleaseRewardModal } from "@/components/reward/ReleaseRewardModal";
import { DeleteReleaseModal } from "@/components/reward/DeleteReleaseModal";
import { DeleteRewardItemModal } from "@/components/reward/DeleteRewardItemModal";
import {
  ArrowUpRightIcon,
  ArchiveBoxIcon,
  CheckCircleIcon,
  TruckIcon,
  UserGroupIcon,
  GiftIcon,
  ClipboardDocumentListIcon,
} from "@heroicons/react/24/outline";
import { useFetch } from "@/hooks/useFetch";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import { Spinner } from "@/components/ui/Spinner";
import { Error } from "@/components/ui/Error";
import { Empty } from "@/components/ui/Empty";
import { SearchInput } from "@/components/ui/SearchInput";
import { Pagination, ShowMore } from "@/components/ui/Pagination";
import { usePagination } from "@/hooks/usePagination";
import { matches } from "@/lib/paginate";
import { DrawerContext } from "@/app/(barangay)/BarangayLayoutClient";
import { SmsConfirmModal } from "@/components/sms/SmsConfirmModal";
import { SMS_ROLES, lastSentText } from "@/lib/sms";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const CATEGORY_COLORS = {
  MEDICINE: "bg-red-50 text-red-700",
  GOODS: "bg-blue-50 text-blue-700",
  SCHOOL_SUPPLIES: "bg-yellow-50 text-yellow-700",
  SERVICES: "bg-purple-50 text-purple-700",
  OTHERS: "bg-gray-100 text-gray-600",
};

const CATEGORY_LABELS = {
  MEDICINE: "Medicine",
  GOODS: "Goods",
  SCHOOL_SUPPLIES: "School Supplies",
  SERVICES: "Services",
  OTHERS: "Others",
};

const REWARD_HEADERS = [
  "Program",
  "Category",
  "Name",
  "Available",
  "Added On",
  "Action",
];
const HISTORY_HEADERS = [
  "Item",
  "Program",
  "Quantity",
  "Resident",
  "Released By",
  "Date",
  "Action",
];

export default function RewardInventoryPage() {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isReleaseModalOpen, setIsReleaseModalOpen] = useState(false);
  const [releaseToDelete, setReleaseToDelete] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [textingItem, setTextingItem] = useState(null);
  const { role } = useContext(DrawerContext);
  const canSendSms = SMS_ROLES.includes(role);
  const [smsRefetchCount, setSmsRefetchCount] = useState(0);
  const { data: smsData } = useFetch({
    url: canSendSms ? "/api/sms/history" : "",
    refetchCount: smsRefetchCount,
  });
  const lastSms = (itemId) =>
    smsData?.broadcasts.find((b) => b.targetId === itemId);
  const [summaryRefetchCount, setSummaryRefetchCount] = useState(0);
  const {
    isLoading: isSummaryLoading,
    isError: isSummaryError,
    data: summaryData,
  } = useFetch({
    url: "/api/rewards/summary",
    refetchCount: summaryRefetchCount,
  });

  const [rewardItemsRefetchCount, setRewardItemRefetchCount] = useState(0);
  const {
    data: rewardItemsData,
    isLoading: isRewardItemsLoading,
    isError: isRewardItemsError,
  } = useFetch({ url: "/api/rewards", refetchCount: rewardItemsRefetchCount });

  const [releaseRefetchCount, setReleaseRefetchCount] = useState(0);
  const {
    data: releaseData,
    isLoading: isReleaseLoading,
    isError: isReleaseError,
  } = useFetch({
    url: "/api/rewards/release",
    refetchCount: releaseRefetchCount,
  });

  const handleSummaryRefetchCount = () =>
    setSummaryRefetchCount((prev) => prev + 1);

  const handleRewardItemsRefetchCount = () =>
    setRewardItemRefetchCount((prev) => prev + 1);

  const handleReleaseRefetchCount = () =>
    setReleaseRefetchCount((prev) => prev + 1);

  // program filters, one for the items and one for the release history
  const [itemProgramFilter, setItemProgramFilter] = useState("ALL");
  const [releaseProgramFilter, setReleaseProgramFilter] = useState("ALL");
  const { data: programsData } = useFetch({ url: "/api/redemption/programs" });

  const rewardItems = rewardItemsData?.rewardItems;
  const rewardReleases = releaseData?.rewardReleases;

  const [itemSearch, setItemSearch] = useState("");
  const [releaseSearch, setReleaseSearch] = useState("");

  const filteredRewardItems = rewardItems
    ?.filter(
      (item) =>
        itemProgramFilter === "ALL" || item.programId === itemProgramFilter,
    )
    .filter((item) => matches(itemSearch, item.name, item.programName));

  const filteredRewardReleases = rewardReleases
    ?.filter(
      (entry) =>
        releaseProgramFilter === "ALL" ||
        entry.programId === releaseProgramFilter,
    )
    .filter((entry) =>
      matches(
        releaseSearch,
        entry.residentName,
        entry.rewardItem?.name,
        entry.beneficiary && formatFullName(entry.beneficiary),
      ),
    );

  const itemPagination = usePagination(
    filteredRewardItems,
    `${itemProgramFilter}|${itemSearch}`,
  );
  const releasePagination = usePagination(
    filteredRewardReleases,
    `${releaseProgramFilter}|${releaseSearch}`,
  );

  // all programs are listed (not just active ones), because items and
  // releases of an inactive program are still in the tables
  const hasPrograms = (programsData?.programs?.length ?? 0) > 0;

  const itemFilterOptions = hasPrograms
    ? [
        {
          value: "ALL",
          label: "All Programs",
          count: rewardItems?.length ?? 0,
        },
        ...programsData.programs.map((p) => ({
          value: p.id,
          label: p.name,
          count:
            rewardItems?.filter((item) => item.programId === p.id).length ?? 0,
        })),
      ]
    : [{ value: "ALL", label: "No programs yet", disabled: true }];

  const releaseFilterOptions = hasPrograms
    ? [
        {
          value: "ALL",
          label: "All Programs",
          count: rewardReleases?.length ?? 0,
        },
        ...programsData.programs.map((p) => ({
          value: p.id,
          label: p.name,
          count:
            rewardReleases?.filter((entry) => entry.programId === p.id)
              .length ?? 0,
        })),
      ]
    : [{ value: "ALL", label: "No programs yet", disabled: true }];

  const itemSearchBox = (
    <SearchInput
      value={itemSearch}
      onChange={setItemSearch}
      placeholder="Search item or program"
    >
      <DropdownFilter
        className="shrink-0"
        options={itemFilterOptions}
        value={itemProgramFilter}
        onChange={setItemProgramFilter}
      />
    </SearchInput>
  );

  const releaseSearchBox = (
    <SearchInput
      value={releaseSearch}
      onChange={setReleaseSearch}
      placeholder="Search resident or item"
    >
      <DropdownFilter
        className="shrink-0"
        options={releaseFilterOptions}
        value={releaseProgramFilter}
        onChange={setReleaseProgramFilter}
      />
    </SearchInput>
  );

  return (
    <Page className="bg-bg!">
      <BarangayTopBar title="Reward Inventory" />
      <PageContent className="md:pl-70! md:p-6 md:gap-7">
        {/* Header */}
        <BarangayHeaderCard
          title="Reward Inventory"
          subtitle="Manage reward stock and track distributions"
        />

        {/* Summary Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="shadow-none! new-border flex flex-col items-start gap-3">
            <p className="text-xs font-medium text-text-secondary">
              Total Items
            </p>

            <div className="flex flex-col gap-1 items-start">
              <p className="md:text-2xl font-bold text-text-primary text-base">
                {isSummaryLoading ? (
                  <Skeleton width={110} />
                ) : (
                  (summaryData?.totalItems ?? 0)
                )}
              </p>
              <div className="flex flex-row items-center w-auto bg-accent/10 px-3 py-1 rounded-xl text-xs gap-1">
                <ArchiveBoxIcon className="w-3 stroke-accent" />
                <p className="text-accent font-medium">Reward items tracked</p>
              </div>
            </div>
          </Card>

          <Card className="shadow-none! new-border flex flex-col items-start gap-3">
            <p className="text-xs font-medium text-text-secondary">
              Total Available
            </p>
            <div className="flex flex-col items-start gap-1">
              <p className="md:text-2xl font-bold text-text-primary text-base">
                {isSummaryLoading ? (
                  <Skeleton width={120} />
                ) : (
                  (summaryData?.totalAvailable ?? 0)
                )}
              </p>
              <div className="flex flex-row items-center w-auto bg-accent/10 px-3 py-1 rounded-xl text-xs gap-1">
                <CheckCircleIcon className="w-3 stroke-accent" />
                <p className="text-accent font-medium">Ready to distribute</p>
              </div>
            </div>
          </Card>

          <Card className="shadow-none! new-border flex flex-col items-start gap-3">
            <p className="text-xs font-medium text-text-secondary">
              Total Released
            </p>
            <div className="flex flex-col items-start gap-1">
              <p className="md:text-2xl font-bold text-text-primary text-base">
                {isSummaryLoading ? (
                  <Skeleton width={120} />
                ) : (
                  (summaryData?.totalReleased ?? 0)
                )}
              </p>
              <div className="flex flex-row items-center w-auto bg-accent/10 px-3 py-1 rounded-xl text-xs gap-1">
                <TruckIcon className="w-3 stroke-accent" />
                <p className="text-accent font-medium">Distributed items</p>
              </div>
            </div>
          </Card>

          <Card className="shadow-none! new-border flex flex-col items-start gap-3">
            <p className="text-xs font-medium text-text-secondary">
              Total Residents
            </p>

            <div className="flex flex-col items-start gap-1">
              <p className="md:text-2xl font-bold text-text-primary text-base">
                {isSummaryLoading ? (
                  <Skeleton width={120} />
                ) : (
                  (summaryData?.distinctResidents ?? 0)
                )}
              </p>
              <div className="flex flex-row items-center w-auto bg-accent/10 px-3 py-1 rounded-xl text-xs gap-1">
                <UserGroupIcon className="w-3 stroke-accent" />
                <p className="text-accent font-medium">Unique recipients</p>
              </div>
            </div>
          </Card>
          {isSummaryError && (
            <div className="col-span-2 md:cols-span-4 w-full text-xs md:text-sm text-text-secondary">
              Unable to load reward summary.{" "}
              <button
                className="text-accent font-medium"
                onClick={() => handleSummaryRefetchCount()}
              >
                Please try again
              </button>
            </div>
          )}
        </section>

        {/* Reward Items */}
        <section className="flex flex-col gap-3">
          <SectionHeader
            title="Reward Items"
            subtitle="Current stock available for distribution"
            icon={<GiftIcon className="w-6 stroke-accent" />}
            buttonLabel="Add Item"
            onAction={() => setIsAddModalOpen(true)}
          />

          {/* Desktop table */}
          <Card
            className={`${inter.className} hidden md:flex md:flex-col px-8 py-6 md:gap-3 md:items-start shadow-none! new-border`}
          >
            {itemSearchBox}
            <div className="w-full overflow-x-auto">
              <table className="w-full text-sm border-collapse text-gray-600">
                <thead className="border-b border-border">
                  <tr>
                    {REWARD_HEADERS.map((h) => (
                      <th
                        key={h}
                        className={`font-medium p-4 text-nowrap ${h === "Action" ? "text-end" : "text-start"}`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {isRewardItemsLoading ? (
                    <tr>
                      <td colSpan={REWARD_HEADERS.length}>
                        <Spinner className="pt-10!" />
                      </td>
                    </tr>
                  ) : isRewardItemsError ? (
                    <tr>
                      <td colSpan={REWARD_HEADERS.length}>
                        <Error
                          text={"Unable to load reward items"}
                          subtext={
                            "Unable to get reward inventory. Please try again."
                          }
                          handleRefetchCount={handleRewardItemsRefetchCount}
                        />
                      </td>
                    </tr>
                  ) : filteredRewardItems?.length === 0 ? (
                    <tr>
                      <td colSpan={REWARD_HEADERS.length}>
                        <Empty
                          text={"No reward items yet"}
                          subtext={
                            itemSearch.trim()
                              ? "No items match your search."
                              : "No items in inventory. Please Add Item to get started."
                          }
                        />
                      </td>
                    </tr>
                  ) : (
                    itemPagination.pageRows.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-bg transition-all duration-150"
                      >
                        <td className="p-4 font-medium text-text-primary text-nowrap">
                          {item.programName}
                        </td>
                        <td className="p-4">
                          <Badge
                            className="text-nowrap"
                            label={CATEGORY_LABELS[item.category]}
                            color={CATEGORY_COLORS[item.category]}
                          />
                        </td>
                        <td className="p-4 text-nowrap">{item.name}</td>
                        <td className="p-4 text-nowrap">
                          <span
                            className={`font-bold tabular-nums ${item.available > 0 ? "text-green-700" : "text-red-600"}`}
                          >
                            {item.available > 0
                              ? item.available
                              : "Out of stock"}
                          </span>
                        </td>
                        <td className="p-4 text-nowrap text-gray-400 text-xs">
                          {formatDate(item.createdAt)}
                        </td>
                        <td className="p-4 text-nowrap">
                          <div className="flex flex-row items-center justify-end gap-2">
                            {canSendSms && item.programIsActive && item.available > 0 && (
                              <button
                                type="button"
                                className="px-3 py-1.5 text-xs font-medium rounded-lg text-accent hover:bg-gray-100 cursor-pointer"
                                onClick={() => setTextingItem(item)}
                              >
                                Text residents
                              </button>
                            )}
                            <button
                              type="button"
                              className="px-3 py-1.5 text-xs font-medium rounded-lg text-admin-accent hover:bg-gray-100 cursor-pointer"
                              onClick={() => setEditingItem(item)}
                            >
                              Edit
                            </button>
                            {item.released === 0 && (
                              <button
                                type="button"
                                className="px-3 py-1.5 text-xs font-medium rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                                onClick={() => setDeletingItem(item)}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                          {lastSms(item.id) && (
                            <p className="text-xs text-gray-400 text-right pt-1">
                              {lastSentText(lastSms(item.id))}
                            </p>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination {...itemPagination} />
          </Card>

          {/* Mobile cards */}
          <div className="flex md:hidden flex-col gap-3">
            {itemSearchBox}
            {isRewardItemsLoading ? (
              Array.from({ length: 1 }, (_, i) => (
                <Card
                  className="flex flex-col items-start gap-2 shadow-none! new-border"
                  key={i}
                >
                  <div className="flex flex-row items-center justify-between w-full gap-2">
                    <Skeleton width={250} />
                    <Skeleton width={115} />
                  </div>
                  <Skeleton width={150} />
                  <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100">
                    <Skeleton width={95} />
                    <Skeleton width={135} />
                  </div>
                </Card>
              ))
            ) : isRewardItemsError ? (
              <Error
                className="p-5!"
                text={"Unable to load reward items"}
                subtext={"Unable to get reward inventory. Please try again."}
                handleRefetchCount={handleRewardItemsRefetchCount}
              />
            ) : filteredRewardItems?.length === 0 ? (
              <div className="flex items-center justify-center">
                <Empty
                  text={"No reward items yet"}
                  subtext={
                    itemSearch.trim()
                      ? "No items match your search."
                      : "No items in inventory. Please Add Item to get started."
                  }
                />
              </div>
            ) : (
              itemPagination.shownRows.map((item) => (
                <Card
                  key={item.id}
                  className="flex flex-col items-start gap-2 shadow-none! new-border"
                >
                  <div className="flex flex-row items-start justify-between w-full gap-2">
                    <p className="text-sm font-medium text-text-primary">
                      {item.programName}
                    </p>
                    <Badge
                      label={CATEGORY_LABELS[item.category]}
                      color={CATEGORY_COLORS[item.category]}
                    />
                  </div>
                  <p className="text-sm font-bold text-text-primary">
                    {item.name}
                  </p>
                  <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100">
                    <span
                      className={`text-sm font-bold tabular-nums ${item.available > 0 ? "text-green-700" : "text-red-600"}`}
                    >
                      {item.available > 0
                        ? `${item.available} available`
                        : "Out of stock"}
                    </span>
                    <p className="text-xs text-gray-400">
                      {formatDate(item.createdAt)}
                    </p>
                  </div>
                  {lastSms(item.id) && (
                    <p className="text-xs text-gray-400">
                      {lastSentText(lastSms(item.id))}
                    </p>
                  )}
                  <div className="flex flex-row items-center justify-end gap-2 w-full">
                    {canSendSms && item.programIsActive && item.available > 0 && (
                      <button
                        type="button"
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 text-accent hover:bg-gray-100 cursor-pointer"
                        onClick={() => setTextingItem(item)}
                      >
                        Text residents
                      </button>
                    )}
                    <button
                      type="button"
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 text-admin-accent hover:bg-gray-100 cursor-pointer"
                      onClick={() => setEditingItem(item)}
                    >
                      Edit
                    </button>
                    {item.released === 0 && (
                      <button
                        type="button"
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        onClick={() => setDeletingItem(item)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </Card>
              ))
            )}
            <ShowMore {...itemPagination} />
          </div>
        </section>

        {/* Release History */}
        <section className="flex flex-col gap-3">
          <SectionHeader
            title="Release History"
            subtitle="Record of all reward distributions"
            icon={<ClipboardDocumentListIcon className="w-6 stroke-accent" />}
            buttonLabel="Release Reward"
            onAction={() => setIsReleaseModalOpen(true)}
          />

          {/* Desktop table */}
          <Card
            className={`${inter.className} hidden md:flex md:flex-col px-8 py-6 md:gap-3 md:items-start shadow-none! new-border`}
          >
            {releaseSearchBox}
            <div className="w-full overflow-x-auto">
              <table className="w-full text-sm border-collapse text-gray-600">
                <thead className="border-b border-border">
                  <tr>
                    {HISTORY_HEADERS.map((h) => (
                      <th
                        key={h}
                        className="font-medium text-start p-4 text-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {isReleaseLoading ? (
                    <tr>
                      <td colSpan={HISTORY_HEADERS.length}>
                        <Spinner className="pt-10!" />
                      </td>
                    </tr>
                  ) : isReleaseError ? (
                    <tr>
                      <td colSpan={HISTORY_HEADERS.length}>
                        <Error
                          text={"Unable to load release history"}
                          subtext={
                            "Unable to get reward release records. Please try again."
                          }
                          handleRefetchCount={handleReleaseRefetchCount}
                        />
                      </td>
                    </tr>
                  ) : filteredRewardReleases?.length === 0 ? (
                    <tr>
                      <td colSpan={HISTORY_HEADERS.length}>
                        <Empty
                          text={"No releases yet"}
                          subtext={
                            releaseSearch.trim()
                              ? "No releases match your search."
                              : "No rewards have been distributed yet."
                          }
                        />
                      </td>
                    </tr>
                  ) : (
                    releasePagination.pageRows.map((entry) => (
                      <tr
                        key={entry?.id}
                        className="hover:bg-bg transition-all duration-150"
                      >
                        <td className="p-4 font-medium text-text-primary text-nowrap">
                          {entry?.rewardItem?.name}
                        </td>
                        <td className="p-4 text-nowrap">
                          {entry?.program?.name}
                        </td>
                        <td className="p-4 font-bold text-text-primary tabular-nums text-nowrap">
                          {entry.quantity}
                        </td>
                        <td className="p-4 text-nowrap">
                          <p>{entry.residentName}</p>
                          {entry.beneficiary && (
                            <p className="text-xs text-gray-400">
                              For: {formatFullName(entry.beneficiary)}
                            </p>
                          )}
                        </td>
                        <td className="p-4 text-nowrap">
                          <p className="font-semibold text-text-primary">
                            {entry.performedBy}
                          </p>
                          <p className="text-xs text-gray-400 capitalize">
                            {entry.performedByRole.toLowerCase()}
                          </p>
                        </td>
                        <td className="p-4 text-nowrap text-gray-400 text-xs">
                          {formatDate(entry.createdAt)}
                        </td>
                        <td className="p-4 text-nowrap">
                          <button
                            type="button"
                            onClick={() => setReleaseToDelete(entry)}
                            className="text-sm font-medium text-red-600 hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination {...releasePagination} />
          </Card>

          {/* Mobile cards */}
          <div className="flex md:hidden flex-col gap-3">
            {releaseSearchBox}
            {isReleaseLoading ? (
              Array.from({ length: 1 }, (_, i) => (
                <Card
                  key={i}
                  className="flex flex-col items-start gap-2 shadow-none! new-border"
                >
                  <div className="flex flex-row items-center justify-between w-full gap-2">
                    <Skeleton width={150} />
                    <Skeleton width={30} />
                  </div>
                  <Skeleton width={150} />
                  <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100">
                    <div>
                      <Skeleton width={150} />
                      <Skeleton width={50} />
                    </div>
                    <Skeleton width={130} />
                  </div>
                </Card>
              ))
            ) : isReleaseError ? (
              <Error
                text={"Unable to load release history"}
                subtext={
                  "Unable to get reward release records. Please try again."
                }
                handleRefetchCount={handleReleaseRefetchCount}
              />
            ) : filteredRewardReleases?.length === 0 ? (
              <Empty
                text={"No releases yet"}
                subtext={
                  releaseSearch.trim()
                    ? "No releases match your search."
                    : "No rewards have been distributed yet."
                }
              />
            ) : (
              releasePagination.shownRows.map((entry) => (
                <Card
                  key={entry.id}
                  className="flex flex-col items-start gap-2 shadow-none! new-border"
                >
                  <div className="flex flex-row items-center justify-between w-full gap-2">
                    <p className="text-sm font-bold text-text-primary">
                      {entry.rewardItem?.name}
                    </p>
                    <p className="text-sm font-bold text-accent tabular-nums">
                      x{entry.quantity}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">
                      {entry.residentName}
                    </p>
                    {entry.beneficiary && (
                      <p className="text-sm text-gray-600">
                        Beneficiary:{" "}
                        <span className="font-semibold text-text-primary">
                          {formatFullName(entry.beneficiary)}
                        </span>
                      </p>
                    )}
                  </div>
                  <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100">
                    <div>
                      <p className="text-xs font-semibold text-text-primary">
                        {entry.performedBy}
                      </p>
                      <p className="text-xs text-gray-400 capitalize">
                        {entry.performedByRole.toLowerCase()}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <p className="text-xs text-gray-400">
                        {formatDate(entry.createdAt)}
                      </p>
                      <button
                        type="button"
                        onClick={() => setReleaseToDelete(entry)}
                        className="text-xs font-medium text-red-600 border border-red-200 rounded-md px-3 py-1 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </Card>
              ))
            )}
            <ShowMore {...releasePagination} />
          </div>
        </section>

        {/* Modals */}
        <AddRewardItemModal
          isOpen={isAddModalOpen}
          setIsModalOpen={setIsAddModalOpen}
          handleRewardItemsRefetchCount={handleRewardItemsRefetchCount}
          handleSummaryRefetchCount={handleSummaryRefetchCount}
        />

        {editingItem && (
          <AddRewardItemModal
            key={editingItem.id}
            isOpen={true}
            editingItem={editingItem}
            setIsModalOpen={() => setEditingItem(null)}
            handleRewardItemsRefetchCount={handleRewardItemsRefetchCount}
            handleSummaryRefetchCount={handleSummaryRefetchCount}
          />
        )}

        {deletingItem && (
          <DeleteRewardItemModal
            item={deletingItem}
            onClose={() => setDeletingItem(null)}
            onDeleted={() => {
              handleRewardItemsRefetchCount();
              handleSummaryRefetchCount();
            }}
          />
        )}

        {textingItem && (
          <SmsConfirmModal
            kind="REWARD"
            targetId={textingItem.id}
            onClose={() => setTextingItem(null)}
            onSent={() => setSmsRefetchCount((prev) => prev + 1)}
          />
        )}

        <ReleaseRewardModal
          isOpen={isReleaseModalOpen}
          onClose={() => setIsReleaseModalOpen(false)}
          handleReleasesRefetchCount={handleReleaseRefetchCount}
          handleSummaryRefetchCount={handleSummaryRefetchCount}
          handleItemsRefetchCount={handleRewardItemsRefetchCount}
        />

        <DeleteReleaseModal
          isOpen={!!releaseToDelete}
          setIsOpen={() => setReleaseToDelete(null)}
          release={releaseToDelete}
          beneficiaryName={
            releaseToDelete?.beneficiary &&
            formatFullName(releaseToDelete.beneficiary)
          }
          handleReleasesRefetchCount={handleReleaseRefetchCount}
          handleSummaryRefetchCount={handleSummaryRefetchCount}
          handleItemsRefetchCount={handleRewardItemsRefetchCount}
        />
      </PageContent>
    </Page>
  );
}
