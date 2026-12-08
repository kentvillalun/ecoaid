"use client";

import { formatCurrency } from "@/lib/formatCurrency";
import { formatDate } from "@/lib/formatDate";
import { Page } from "@/components/layout/Page";
import { PageContent } from "@/components/layout/PageContent";
import { BarangayTopBar } from "@/components/navigation/BarangayTopBar";
import { TransactionCard } from "@/components/redemption/TransactionCard";
import { TransactionTable } from "@/components/redemption/TransactionTable";
import { BarangayHeaderCard } from "@/components/ui/BarangayHeaderCard";
import { Card } from "@/components/ui/Card";
import { LabelValue } from "@/components/ui/LabelValue";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { DropdownFilter } from "@/components/ui/DropdownFilter";
import { GiftIcon, Bars3BottomLeftIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { createPortal } from "react-dom";
import { AddProgramModal } from "@/components/redemption/modals/AddProgramModal";
import { useFetch } from "@/hooks/useFetch";
import { MaterialTag } from "@/components/ui/MaterialTag";
import { RecordTransactionModal } from "@/components/redemption/modals/RecordTransactionModal";
import { Error } from "@/components/ui/Error";
import { Spinner } from "@/components/ui/Spinner";
import { useRouter } from "next/navigation";
import { Empty } from "@/components/ui/Empty";
import { formatMaterialRate } from "@/lib/formatMaterialRate";
import { SearchInput } from "@/components/ui/SearchInput";
import { StatusChip } from "@/components/ui/StatusChip";
import { Pagination, ShowMore } from "@/components/ui/Pagination";
import { usePagination } from "@/hooks/usePagination";
import { matches } from "@/lib/paginate";

// each tab's key lists the isActive values it shows
const PROGRAM_TABS = [
  { key: [true], label: "Active" },
  { key: [false], label: "Inactive" },
];

export default function RedemptionProgramPage() {
  const [isProgramModalOpen, setIsProgramModalOpen] = useState(false);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [programFilter, setProgramFilter] = useState("ALL");
  const [programTab, setProgramTab] = useState(PROGRAM_TABS[0].key);
  const url = "/api/redemption/programs";
  const [refetchCount, setRefetchCount] = useState(0);
  const [transactionRefetchCount, setTransactionRefetchCount] = useState(0);
  const { data, isError, isLoading } = useFetch({ url, refetchCount });
  const router = useRouter();

  const activePrograms = data?.programs?.filter((p) => p.isActive) ?? [];

  const shownPrograms =
    data?.programs?.filter((p) => programTab.includes(p.isActive)) ?? [];
  const tabName = programTab === PROGRAM_TABS[0].key ? "active" : "inactive";

  const transactionUrl = "/api/redemption/transactions";
  const {
    data: transactionData,
    isLoading: transactionIsLoading,
    isError: transactionIsError,
  } = useFetch({
    url: transactionUrl,
    refetchCount: transactionRefetchCount,
  });

  const { data: currentBarangayData } = useFetch({
    url: "/api/auth/barangay/me",
  });

  const [search, setSearch] = useState("");

  const filteredTransactions = transactionData?.transactions
    ?.filter((t) => programFilter === "ALL" || t?.program?.id === programFilter)
    .filter((t) => matches(search, t.residentName));

  const pagination = usePagination(
    filteredTransactions,
    `${programFilter}|${search}`,
  );

  const emptySubtext = search.trim()
    ? "No transactions match your search."
    : undefined;

  const hasPrograms = (data?.programs?.length ?? 0) > 0;

  const programFilterOptions = hasPrograms
    ? [
        {
          value: "ALL",
          label: "All Programs",
          count: transactionData?.transactions?.length ?? 0,
        },
        ...activePrograms.map((p) => ({
          value: p.id,
          label: p.name,
          count:
            transactionData?.transactions?.filter(
              (t) => t?.program?.id === p.id,
            ).length ?? 0,
        })),
      ]
    : [{ value: "ALL", label: "No programs yet", disabled: true }];

  const handleTransactionRefetch = () =>
    setTransactionRefetchCount((prev) => prev + 1);
  const handleProgramRefetch = () => setRefetchCount((prev) => prev + 1);

  const searchBox = (
    <SearchInput
      value={search}
      onChange={setSearch}
      placeholder="Search resident"
    >
      <DropdownFilter
        className="shrink-0"
        options={programFilterOptions}
        value={programFilter}
        onChange={setProgramFilter}
      />
    </SearchInput>
  );

  return (
    <Page className="bg-bg!">
      <BarangayTopBar title={"Redemption Management"} />
      <PageContent className=" md:pl-70! md:p-6 md:gap-7">
        <BarangayHeaderCard
          title={"Redemption Management"}
          subtitle={"Create and manage redemption programs and transactions"}
        />

        {/* Add Program modal */}
        {isProgramModalOpen &&
          createPortal(
            <AddProgramModal
              isProgramModalOpen={isProgramModalOpen}
              setIsProgramModalOpen={setIsProgramModalOpen}
              setRefetchCount={setRefetchCount}
            />,
            document.body,
          )}

        {/* Add Transaction modal */}
        {isTransactionModalOpen &&
          createPortal(
            <RecordTransactionModal
              isTransactionModalOpen={isTransactionModalOpen}
              setIsTransactionModalOpen={setIsTransactionModalOpen}
              setTransactionRefetchCount={setTransactionRefetchCount}
              data={data.programs}
              currentBarangayData={currentBarangayData}
            />,
            document.body,
          )}

        <section className="flex flex-col gap-3">
          <SectionHeader
            title={"Programs"}
            subtitle={"Your redemption programs"}
            icon={<GiftIcon className="w-6 stroke-accent" />}
            buttonLabel={"Add Program"}
            onAction={() => setIsProgramModalOpen(true)}
          />

          {hasPrograms && (
            <StatusChip
              STATUS_TABS={PROGRAM_TABS}
              currentTab={programTab}
              setCurrentTab={setProgramTab}
              data={data.programs}
              className="pb-0"
              getItemValue={(program) => program.isActive}
            />
          )}

          {isLoading ? (
            <div className="flex items-center justify-center">
              <Spinner className="p-7!" />
            </div>
          ) : isError ? (
            <div className="flex items-center justify-center">
              <Error handleRefetchCount={handleProgramRefetch} />
            </div>
          ) : data?.programs?.length === 0 ? (
            <div className="flex items-center justify-center">
              <Empty
                text={"No redemption programs yet"}
                subtext={
                  "Please register a new redemption program by tapping the Add Program button above."
                }
              />
            </div>
          ) : data && shownPrograms.length === 0 ? (
            <div className="flex items-center justify-center">
              <Empty className="" text={`No ${tabName} programs`} />
            </div>
          ) : (
            <div
              className={`grid gap-3 ${shownPrograms.length === 1 && "grid-cols-1"} ${shownPrograms.length === 2 && "md:grid-cols-2"} ${shownPrograms.length >= 3 && "md:grid-cols-2 lg:grid-cols-3"}`}
            >
              {shownPrograms.map((p) => (
                <Card
                  className={`flex shadow-none! new-border flex-col gap-2 p-5! hover:-translate-y-0.5 transition-all duration-200 ease-in-out hover:cursor-pointer ${shownPrograms.length === 1 ? "items-center" : "items-start"}`}
                  key={p.id}
                  handleClick={() =>
                    router.push(`/redemption/programs/${p.id}`)
                  }
                >
                  <div
                    className={`flex flex-row items-center  w-full ${shownPrograms.length === 1 ? "justify-center gap-2" : "justify-between"}`}
                  >
                    <h4 className="text-base font-semibold">{p.name}</h4>
                    <span
                      className={`text-xs font-medium px-3 py-1 rounded-full ${p.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                    >
                      {p.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div
                    className={`grid gap-y-2 grid-cols-3 ${shownPrograms.length === 1 ? "md:grid-cols-4" : "md:grid-cols-2"}`}
                  >
                    <LabelValue
                      name="Budget"
                      value={formatCurrency(p.allotedBudget)}
                    />
                    <LabelValue
                      className="text-nowrap"
                      name="Redemption Mode"
                      value={p.isCashMode ? "Cash" : "Points"}
                    />
                    <LabelValue
                      className={`text-nowrap ${shownPrograms.length === 1 ? "" : "md:col-span-2"}`}
                      name="Redemption Type"
                      value={p.allowDuplicates ? "Continuous" : "One-time"}
                    />
                    <LabelValue
                      className="text-nowrap"
                      name="Created"
                      value={formatDate(p.createdAt)}
                    />
                  </div>

                  <div
                    className={`flex flex-row flex-wrap gap-1 pt-3 border-t border-gray-100 w-full ${shownPrograms.length === 1 ? "items-center justify-center" : ""}`}
                  >
                    {p.programMaterial.map((m) => (
                      <MaterialTag
                        type={m?.material?.category?.name}
                        materialName={m?.material?.name}
                        points={formatMaterialRate(m, p?.isCashMode)}
                        key={m.id}
                      />
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <SectionHeader
            title={"Transaction history"}
            subtitle={"All recorded redemptions"}
            icon={<Bars3BottomLeftIcon className="w-6 stroke-accent" />}
            buttonLabel={"Record transaction"}
            onAction={() => setIsTransactionModalOpen(true)}
          />

          <TransactionTable
            data={{ transactions: filteredTransactions && pagination.pageRows }}
            isLoading={transactionIsLoading}
            isError={transactionIsError}
            handleRefetchCount={handleTransactionRefetch}
            emptySubtext={emptySubtext}
            toolbar={searchBox}
            footer={<Pagination {...pagination} />}
          />
          <div className="md:hidden">{searchBox}</div>
          <TransactionCard
            data={{
              transactions: filteredTransactions && pagination.shownRows,
            }}
            isLoading={transactionIsLoading}
            isError={transactionIsError}
            handleRefetchCount={handleTransactionRefetch}
            emptySubtext={emptySubtext}
          />
          <div className="md:hidden">
            <ShowMore {...pagination} />
          </div>
        </section>
      </PageContent>
    </Page>
  );
}
