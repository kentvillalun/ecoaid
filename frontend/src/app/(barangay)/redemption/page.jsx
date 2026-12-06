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

export default function RedemptionProgramPage() {
  const [isProgramModalOpen, setIsProgramModalOpen] = useState(false);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [programFilter, setProgramFilter] = useState("ALL");
  const url = "/api/redemption/programs";
  const [refetchCount, setRefetchCount] = useState(0);
  const [transactionRefetchCount, setTransactionRefetchCount] = useState(0);
  const { data, isError, isLoading } = useFetch({ url, refetchCount });
  const router = useRouter();

  const activePrograms = data?.programs?.filter((p) => p.isActive) ?? [];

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

  const filteredTransactions =
    programFilter === "ALL"
      ? transactionData?.transactions
      : transactionData?.transactions?.filter(
          (t) => t?.program?.id === programFilter,
        );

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
            subtitle={"Active redemption programs"}
            icon={<GiftIcon className="w-6 stroke-accent" />}
            buttonLabel={"Add Program"}
            onAction={() => setIsProgramModalOpen(true)}
          />

          {isLoading ? (
            <Spinner className="p-7!" />
          ) : isError ? (
            <Error handleRefetchCount={handleProgramRefetch} />
          ) : data?.programs?.length === 0 ? (
            <Empty
              text={"No redemption programs yet"}
              subtext={
                "Please register a new redemption program by tapping the Add Program button above."
              }
            />
          ) : (
            <div
              className={`grid gap-3 ${data?.programs.length === 1 && "grid-cols-1"} ${data?.programs.length === 2 && "md:grid-cols-2"} ${data?.programs.length >= 3 && "md:grid-cols-2 lg:grid-cols-3"}`}
            >
              {data?.programs.map((p) => (
                <Card
                  className={`flex shadow-none! new-border flex-col gap-2 p-5! hover:-translate-y-0.5 transition-all duration-200 ease-in-out hover:cursor-pointer ${data?.programs?.length === 1 ? "items-center" : "items-start"}`}
                  key={p.id}
                  handleClick={() =>
                    router.push(`/redemption/programs/${p.id}`)
                  }
                >
                  <div
                    className={`flex flex-row items-center  w-full ${data?.programs?.length === 1 ? "justify-center gap-2" : "justify-between"}`}
                  >
                    <h4 className="text-base font-semibold">{p.name}</h4>
                    <span
                      className={`text-xs font-medium px-3 py-1 rounded-full ${p.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                    >
                      {p.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div className={`grid gap-y-2 grid-cols-3 ${data?.programs?.length === 1 ? "md:grid-cols-4" : "md:grid-cols-2"}`}>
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
                      className={`text-nowrap ${data?.programs?.length === 1 ? "" : "md:col-span-2"}`}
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
                    className={`flex flex-row flex-wrap gap-1 pt-3 border-t border-gray-100 w-full ${data?.programs?.length === 1 ? "items-center justify-center" : ""}`}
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

          <DropdownFilter
            id="programFilter"
            options={programFilterOptions}
            value={programFilter}
            onChange={setProgramFilter}
          />

          <TransactionTable
            data={{ transactions: filteredTransactions }}
            isLoading={transactionIsLoading}
            isError={transactionIsError}
            handleRefetchCount={handleTransactionRefetch}
          />
          <TransactionCard
            data={{ transactions: filteredTransactions }}
            isLoading={transactionIsLoading}
            isError={transactionIsError}
            handleRefetchCount={handleTransactionRefetch}
          />
        </section>
      </PageContent>
    </Page>
  );
}
