"use client";

import { formatFullName } from "@/lib/formatFullName";
import { Inter } from "next/font/google";
import { Page } from "@/components/layout/Page";
import { PageContent } from "@/components/layout/PageContent";
import { BarangayTopBar } from "@/components/navigation/BarangayTopBar";
import { BarangayHeaderCard } from "@/components/ui/BarangayHeaderCard";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Badge } from "@/components/ui/Badge";
import { IconContainer } from "@/components/ui/IconContainer";
import { SearchInput } from "@/components/ui/SearchInput";
import { DropdownFilter } from "@/components/ui/DropdownFilter";
import { Pagination, ShowMore } from "@/components/ui/Pagination";
import { usePagination } from "@/hooks/usePagination";
import { matches } from "@/lib/paginate";
import { formatDate } from "@/lib/formatDate";
import {
  UsersIcon,
  ArrowUpRightIcon,
  CheckBadgeIcon,
  ExclamationCircleIcon,
  NoSymbolIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { useState } from "react";
import { useFetch } from "@/hooks/useFetch";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/Spinner";
import { Error } from "@/components/ui/Error";
import { Empty } from "@/components/ui/Empty";
import { EditResidentModal } from "@/components/residents/EditResidentModal";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const STATUS_COLORS = {
  VERIFIED: "bg-green-50 text-green-700",
  UNVERIFIED: "bg-yellow-50 text-yellow-700",
  BANNED: "bg-red-50 text-red-700",
  BLOCKED: "bg-gray-100 text-gray-700",
};

const STATUS_LABELS = {
  VERIFIED: "Verified",
  UNVERIFIED: "Unverified",
  BANNED: "Banned",
  BLOCKED: "Blocked",
};

// One status per resident. Deactivated accounts win over verification:
// BANNED = was verified, BLOCKED = never got verified.
const getResidentStatus = (resident) => {
  if (!resident.isActive) return resident.isVerified ? "BANNED" : "BLOCKED";
  return resident.isVerified ? "VERIFIED" : "UNVERIFIED";
};

const TABLE_HEADERS = [
  "Name",
  "Sitio",
  "Contact",
  "Status",
  "Registered",
  "Action",
];

export default function ResidentsPage() {
  const [refetchCount, setRefetchCount] = useState(0);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const { data, isLoading, isError } = useFetch({
    url: "/api/resident/",
    refetchCount,
  });

  const [currentResidentData, setCurrentResidentData] = useState([]);

  const handleRefetchCount = () => setRefetchCount((prev) => prev + 1);

  const { makeRequest } = useMutation();
  const [verifyingId, setVerifyingId] = useState(null);

  // staff confirmed this is a real resident, so no transaction is needed
  const handleVerify = async (resident) => {
    setVerifyingId(resident.id);
    const success = await makeRequest({
      method: "PATCH",
      url: `/api/resident/${resident.id}`,
      body: { isVerified: true },
    });
    setVerifyingId(null);

    if (success) {
      toast.success(`${formatFullName(resident)} is now verified`);
      handleRefetchCount();
    } else {
      toast.error("Verification failed. Please try again");
    }
  };

  const [sitioFilter, setSitioFilter] = useState("ALL");
  const { data: sitioData } = useFetch({ url: "/api/barangay/sitio" });

  const sitioFilterOptions = [
    {
      value: "ALL",
      label: "All sitios",
      count: data?.residents?.length ?? 0,
    },
    ...(sitioData?.sitios ?? []).map((s) => ({
      value: s.id,
      label: s.name,
      count: data?.residents?.filter((r) => r.sitioId === s.id).length ?? 0,
    })),
    {
      value: "NO_SITIO",
      label: "No sitios",
      count: data?.residents?.filter((r) => !r.sitioId).length,
    },
  ];

  const [search, setSearch] = useState("");

  const filteredResidents = data?.residents
    ?.filter(
      (r) =>
        sitioFilter === "ALL" ||
        (sitioFilter === "NO_SITIO" && !r.sitioId) ||
        r.sitioId === sitioFilter,
    )
    .filter((r) => matches(search, formatFullName(r), r.phoneNumber));

  const pagination = usePagination(filteredResidents, `${sitioFilter}|${search}`);

  // rendered beside the desktop search and above the mobile one
  const sitioDropdown = (id) =>
    // Hidden when the barangay has no sitios
    sitioData?.sitios?.length > 0 && (
      <DropdownFilter
        id={id}
        className="shrink-0"
        options={sitioFilterOptions}
        value={sitioFilter}
        onChange={setSitioFilter}
      />
    );

  const emptySubtext = search.trim()
    ? "No residents match your search."
    : sitioFilter === "ALL"
      ? "There are no registered residents yet."
      : "No residents registered in this sitio.";

  const totalCount = data?.residents?.length;
  const verifiedCount = data?.residents?.filter(
    (r) => getResidentStatus(r) === "VERIFIED",
  ).length;
  const unverifiedCount = data?.residents?.filter(
    (r) => getResidentStatus(r) === "UNVERIFIED",
  ).length;
  // banned + blocked, so verified + unverified + deactivated = total
  const deactivatedCount = data?.residents?.filter((r) => !r.isActive).length;
  // residents who reached the photo-mismatch limit, computed by the backend
  const flaggedResidents = data?.residents?.filter((r) => r.isFlagged) ?? [];

  return (
    <Page className="bg-bg!">
      <BarangayTopBar title="Residents" />
      <PageContent className="md:pl-70! md:p-6 md:gap-7">
        {/* Header */}
        <BarangayHeaderCard
          title="Residents"
          subtitle="Household account & verification status"
        />

        {/* Summary Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="shadow-none! new-border flex flex-col items-start gap-3">
            <p className="text-xs font-medium text-text-secondary">
              Total Residents
            </p>

            <div className="flex flex-col items-start gap-1">
              {isLoading ? (
                <p className="md:text-2xl font-bold text-text-primary text-base">
                  0
                </p>
              ) : isError ? (
                <p className="font-bold text-text-primary text-sm">
                  Data not available
                </p>
              ) : (
                <p className="md:text-2xl font-bold text-text-primary text-base">
                  {totalCount ?? 0}
                </p>
              )}
              <div className="flex flex-row items-center w-auto bg-accent/10 px-3 py-1 rounded-xl text-xs gap-1 ">
                <UsersIcon className="w-3 stroke-accent" />
                <p className="text-accent font-medium hidden md:flex">
                  Registered accounts
                </p>
                <p className="text-accent font-medium flex md:hidden">
                  Registered
                </p>
              </div>
            </div>
          </Card>

          <Card className="shadow-none! new-border flex flex-col items-start gap-3">
            <p className="text-xs font-medium text-text-secondary">Verified</p>

            <div className="flex flex-col items-start gap-1">
              {isLoading ? (
                <p className="md:text-2xl font-bold text-text-primary text-base">
                  0
                </p>
              ) : isError ? (
                <p className="font-bold text-text-primary text-sm">
                  Data not available
                </p>
              ) : (
                <p className="md:text-2xl font-bold text-text-primary text-base">
                  {verifiedCount ?? 0}
                </p>
              )}
              <div className="flex flex-row items-center w-auto bg-accent/10 px-3 py-1 rounded-xl text-xs gap-1">
                <CheckBadgeIcon className="w-3 stroke-accent" />

                <p className="text-accent font-medium md:hidden flex">
                  Verified
                </p>
                <p className="text-accent font-medium md:flex hidden">
                  Verified accounts
                </p>
              </div>
            </div>
          </Card>

          <Card className="shadow-none! new-border flex flex-col items-start gap-3">
            <p className="text-xs font-medium text-text-secondary">
              Unverified
            </p>

            <div className="flex flex-col gap-1 items-start">
              {isLoading ? (
                <p className="md:text-2xl font-bold text-text-primary text-base">
                  0
                </p>
              ) : isError ? (
                <p className="font-bold text-text-primary text-sm">
                  Data not available
                </p>
              ) : (
                <p className="md:text-2xl font-bold text-text-primary text-base">
                  {unverifiedCount ?? 0}
                </p>
              )}
              <div className="flex flex-row items-center w-auto bg-accent/10 px-3 py-1 rounded-xl text-xs gap-1">
                <ExclamationCircleIcon className="w-3 stroke-accent" />
                <p className="text-accent font-medium">
                  No completed transactions yet
                </p>
              </div>
            </div>
          </Card>
          <Card className="shadow-none! new-border flex flex-col items-start gap-3">
            <p className="text-xs font-medium text-text-secondary">
              Deactivated
            </p>

            <div className="flex flex-col gap-1 items-start">
              {isLoading ? (
                <p className="md:text-2xl font-bold text-text-primary text-base">
                  0
                </p>
              ) : isError ? (
                <p className="font-bold text-text-primary text-sm">
                  Data not available
                </p>
              ) : (
                <p className="md:text-2xl font-bold text-text-primary text-base">
                  {deactivatedCount ?? 0}
                </p>
              )}
              <div className="flex flex-row items-center w-auto bg-accent/10 px-3 py-1 rounded-xl text-xs gap-1">
                <NoSymbolIcon className="w-3 stroke-accent" />
                <p className="text-accent font-medium">Banned or blocked</p>
              </div>
            </div>
          </Card>
        </section>

        {/* Residents who reached the mismatch limit: staff review, then decide */}
        {flaggedResidents.length > 0 && (
          <Card className="shadow-none! new-border flex flex-col items-start gap-3">
            <div className="flex flex-row items-center gap-2">
              <ExclamationTriangleIcon className="w-5 stroke-accent" />
              <p className="text-sm font-semibold text-text-primary">
                Needs review ({flaggedResidents.length})
              </p>
            </div>
            <p className="text-xs text-text-secondary">
              These residents reached the photo mismatch limit. Open a resident
              to deactivate the account if needed.
            </p>
            <div className="flex flex-col w-full divide-y divide-gray-200">
              {flaggedResidents.map((resident) => (
                <div
                  key={resident.id}
                  className="flex flex-row items-center justify-between gap-3 py-2"
                >
                  <div className="flex flex-col">
                    <p className="text-sm font-medium text-text-primary">
                      {formatFullName(resident)}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {resident.mismatchCount} photo{" "}
                      {resident.mismatchCount === 1 ? "mismatch" : "mismatches"}
                      {resident.reactivatedAt && " since the ban was lifted"}
                    </p>
                  </div>
                  <button
                    className="text-xs text-accent font-medium new-border px-3 py-1.5 rounded-xl"
                    onClick={() => {
                      setIsEditModalOpen(true);
                      setCurrentResidentData(resident);
                    }}
                  >
                    Review
                  </button>
                </div>
              ))}
            </div>
          </Card>
        )}

        <section className="flex flex-col gap-3">
          <SectionHeader
            title="Residents"
            subtitle="All registered residents in your barangay"
            icon={<UsersIcon className="w-6 stroke-accent" />}
            noButton
          />

          {/* Desktop table */}
          <Card
            className={`${inter.className} hidden md:flex md:flex-col px-8 py-6 md:gap-3 md:items-start shadow-none! new-border`}
          >
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search name or phone number"
            >
              {sitioDropdown("sitioFilter")}
            </SearchInput>
            <div className="w-full overflow-x-auto">
              <table className="w-full text-sm border-collapse text-gray-600">
                <thead className="border-b border-border">
                  <tr>
                    {TABLE_HEADERS.map((h) => (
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
                  {isLoading ? (
                    <tr>
                      <td colSpan={TABLE_HEADERS.length}>
                        <Spinner />
                      </td>
                    </tr>
                  ) : isError ? (
                    <tr>
                      <td colSpan={TABLE_HEADERS.length}>
                        <Error handleRefetchCount={handleRefetchCount} />
                      </td>
                    </tr>
                  ) : filteredResidents?.length === 0 ? (
                    <tr>
                      <td colSpan={TABLE_HEADERS.length}>
                        <Empty text="No residents" subtext={emptySubtext} />
                      </td>
                    </tr>
                  ) : (
                    pagination.pageRows.map((resident) => (
                      <tr
                        key={resident.id}
                        className="hover:bg-bg transition-all duration-150"
                      >
                        <td className="p-4 font-bold text-text-primary text-nowrap">
                          {formatFullName(resident)}
                        </td>
                        <td className="p-4 text-gray-500 text-xs text-nowrap">
                          {[resident.purok].filter(Boolean).join(", ") || "—"}
                        </td>
                        <td className="p-4 text-gray-500 text-nowrap">
                          {resident.phoneNumber}
                        </td>
                        <td className="p-4">
                          <Badge
                            label={STATUS_LABELS[getResidentStatus(resident)]}
                            color={STATUS_COLORS[getResidentStatus(resident)]}
                          />
                        </td>
                        <td className="p-4 text-nowrap text-gray-400 text-xs">
                          {formatDate(resident.createdAt)}
                        </td>
                        <td className="p-4">
                          <div className="flex flex-row items-center gap-3">
                            {!resident.isVerified && resident.isActive && (
                              <button
                                className="text-green-600 hover:underline disabled:opacity-50"
                                disabled={verifyingId === resident.id}
                                onClick={() => handleVerify(resident)}
                              >
                                Verify
                              </button>
                            )}
                            <button
                              className="text-accent hover:underline"
                              onClick={() => {
                                setIsEditModalOpen(true);
                                setCurrentResidentData(resident);
                              }}
                            >
                              Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination {...pagination} />
          </Card>

          {/* Mobile cards */}
          <div className="flex md:hidden flex-col gap-2">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search name or phone number"
            >
              {sitioDropdown("sitioFilterMobile")}
            </SearchInput>
            {isLoading ? (
              Array.from({ length: 1 }).map((_, index) => (
                <Card
                  key={index}
                  className="flex flex-col items-start gap-2 shadow-none! new-border"
                >
                  <div className="flex flex-row items-center justify-between w-full gap-2">
                    <Skeleton width={160} />
                    <Skeleton width={50} />
                  </div>
                  <Skeleton width={120} />
                  <Skeleton width={90} />
                </Card>
              ))
            ) : isError ? (
              <Error handleRefetchCount={handleRefetchCount} />
            ) : filteredResidents?.length === 0 ? (
              <Empty text="No residents" subtext={emptySubtext} />
            ) : (
              pagination.shownRows.map((resident) => (
                <Card
                  key={resident.id}
                  className="flex flex-col items-start gap-2 shadow-none! new-border"
                >
                  <div className="flex flex-row items-center justify-between w-full gap-2">
                    <p className="text-sm font-bold text-text-primary">
                      {formatFullName(resident)}
                    </p>
                    <Badge
                      label={STATUS_LABELS[getResidentStatus(resident)]}
                      color={STATUS_COLORS[getResidentStatus(resident)]}
                    />
                  </div>
                  <div className="flex flex-row items-center gap-2">
                    <p className="text-xs text-gray-500">
                      {[resident.address, resident.purok]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </p>
                    <p className="text-xs text-gray-500">
                      {resident.phoneNumber}
                    </p>
                  </div>
                  <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100">
                    <p className="text-xs text-gray-400">
                      {formatDate(resident.createdAt)}
                    </p>
                    <div className="flex flex-row items-center gap-2">
                      {!resident.isVerified && resident.isActive && (
                        <button
                          className="text-xs text-green-600 font-medium new-border px-3 py-1.5 rounded-xl disabled:opacity-50"
                          disabled={verifyingId === resident.id}
                          onClick={() => handleVerify(resident)}
                        >
                          Verify
                        </button>
                      )}
                      <button
                        className="text-xs text-accent font-medium new-border px-3 py-1.5 rounded-xl"
                        onClick={() => {
                          setIsEditModalOpen(true);
                          setCurrentResidentData(resident);
                        }}
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                </Card>
              ))
            )}
            <ShowMore {...pagination} />
          </div>
        </section>
      </PageContent>

      <EditResidentModal
        key={currentResidentData?.id}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        currentResidentData={currentResidentData}
        handleRefetchCount={handleRefetchCount}
      />
    </Page>
  );
}
