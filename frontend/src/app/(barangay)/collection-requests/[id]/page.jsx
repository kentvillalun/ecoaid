"use client";

import { formatQty } from "@/lib/formatQty";
import { formatFullName } from "@/lib/formatFullName";
import { Page } from "@/components/layout/Page";
import { PageContent } from "@/components/layout/PageContent";
import { BarangayTopBar } from "@/components/navigation/BarangayTopBar";
import { RequestDetailHeader } from "@/components/requests/RequestDetailHeader";
import { Card } from "@/components/ui/Card";
import { LabelValue } from "@/components/ui/LabelValue";
import { formatDate } from "@/lib/formatDate";
import { useParams } from "next/navigation";
import { useFetch } from "@/hooks/useFetch";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";
import { PendingActions } from "@/components/requests/actions/PendingActions";
import { ApprovedActions } from "@/components/requests/actions/ApprovedActions";
import { InProgressActions } from "@/components/requests/actions/InProgressActions";
import { useRouter } from "next/navigation";
import { CameraIcon } from "@heroicons/react/24/outline";
import { MaterialTag } from "@/components/ui/MaterialTag";
import { Spinner } from "@/components/ui/Spinner";
import { useState } from "react";
import { Error } from "@/components/ui/Error";

export default function RequestDetails() {
  const [refetchCount, setRefetchCount] = useState(0);
  const { id } = useParams();
  const url = `/api/pickup-requests/collection-requests/${id}`;
  const { isLoading, isError, data } = useFetch({ url, refetchCount });

  const handleRefetchCount = () => setRefetchCount((prev) => prev + 1);

  // staff can correct the photo-mismatch flag once the request is closed
  const { makeRequest, isLoading: isSavingMismatch, errorMessageRef } = useMutation();
  // set after a save, so the switch updates without reloading the whole page
  const [savedMismatch, setSavedMismatch] = useState(null);
  const handleMismatchToggle = async (next) => {
    const success = await makeRequest({
      method: "PATCH",
      url: `${url}/mismatch`,
      body: { photoMismatch: next },
    });

    if (success) {
      toast.success(next ? "Marked as photo mismatch" : "Mismatch removed");
      setSavedMismatch(next);
    } else {
      toast.error(errorMessageRef.current ?? "Something went wrong");
    }
  };

  const [categoriesRefetchCount, setCategotiesRefetchCount] = useState(0);
  const { data: categoriesData } = useFetch({
    url: `/api/material/categories/barangay`,
    refetchCount: categoriesRefetchCount,
  });

  const router = useRouter();
  const req = data?.request;
  const status = req?.status;
  const photoMismatch = savedMismatch ?? req?.photoMismatch === true;

  // Build timeline events based on status
  const timelineEvents = [
    { label: "Submitted", value: req?.createdAt, show: true },
    {
      label: "Approved",
      value: req?.approvedAt,
      show: ["APPROVED", "IN_PROGRESS", "COLLECTED"].includes(status),
    },
    {
      label: "Collected",
      value: req?.collectedAt,
      show: status === "COLLECTED",
    },
    { label: "Rejected", value: req?.rejectedAt, show: status === "REJECTED" },
    {
      label: status === "CANCELLED" ? "Cancelled" : "Expired",
      value: req?.closedAt,
      show: ["CANCELLED", "EXPIRED"].includes(status),
    },
  ].filter((e) => e.show);

  return (
    <Page className="bg-bg!">
      <BarangayTopBar title={"Collection Request"} />
      <PageContent className="md:pl-70! md:p-6 md:gap-7">
        <RequestDetailHeader type={status} />

        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Spinner />
          </div>
        ) : isError ? (
          <div className="flex items-center justify-center h-full">
            <Error handleRefetchCount={handleRefetchCount} />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {/* Info cards row */}
            <div
              className={`grid grid-cols-1 md:grid-cols-2 gap-3 ${status !== "COLLECTED" ? "lg:grid-cols-2" : "lg:grid-cols-3"}`}
            >
              <Card className="flex flex-col items-start gap-3 shadow-none! new-border">
                <h3 className="font-semibold text-xs md:text-sm text-gray-600 border-b border-gray-100 pb-2 w-full">
                  Resident Information
                </h3>
                <LabelValue
                  name={"Full name"}
                  value={`${req?.user?.firstName ? formatFullName(req.user) : "Name not set"}`}
                />
                <LabelValue
                  name={"Contact number"}
                  value={req?.user?.phoneNumber}
                />
                {req?.user?.sitio?.name && (
                  <LabelValue name={"Sitio"} value={req?.user?.sitio?.name} />
                )}
              </Card>

              <Card className="flex flex-col items-start gap-3 shadow-none! new-border">
                <h3 className="font-semibold text-xs md:text-sm text-gray-600 border-b border-gray-100 pb-2 w-full">
                  Request Information
                </h3>
                <LabelValue
                  name={"Material category"}
                  value={
                    <MaterialTag
                      type={
                        req?.isAssorted === true
                          ? "Assorted"
                          : req?.material?.category?.name
                      }
                      textOnly={true}
                    />
                  }
                />
                {req?.isAssorted === true ? (
                  <LabelValue
                    name={"Materials"}
                    value={"See finalized collection below"}
                    valueClassName="text-sm text-gray-500 italic"
                  />
                ) : (
                  <LabelValue
                    name={"Material name"}
                    value={
                      <MaterialTag
                        type={req?.material?.category?.name}
                        textOnly={true}
                        materialName={req?.material?.name}
                      />
                    }
                  />
                )}
                <LabelValue
                  name={"Estimated values"}
                  value={`${req?.estimatedValue} ${req?.estimatedUnit === "PIECE" ? "pcs" : req?.estimatedUnit}`}
                  valueClassName="lowercase"
                />
                <LabelValue
                  name={"Notes"}
                  value={req?.notes || "No notes available"}
                />
                {status === "REJECTED" && (
                  <LabelValue
                    name={"Rejection reason"}
                    value={req?.rejectionReason}
                  />
                )}
              </Card>

              {status === "COLLECTED" && (
                <Card className="flex flex-col items-start gap-3 md:col-span-2 lg:col-span-1 shadow-none! new-border">
                  <h3 className="font-semibold text-xs md:text-sm text-gray-600 border-b border-gray-100 pb-2 w-full">
                    Finalized Collection
                  </h3>
                  <div className="w-full flex flex-col gap-2">
                    <div className="grid grid-cols-4 gap-2 w-full">
                      <p className="text-xs text-gray-600 font-medium col-span-2">
                        Material
                      </p>
                      <p className="text-xs text-gray-600 font-medium">Value</p>
                      <p className="text-xs text-gray-600 font-medium">Unit</p>
                    </div>
                    {req?.collectionItems.map((item, index) => (
                      <div
                        className="grid grid-cols-4 gap-2 w-full pt-2 border-t border-gray-100"
                        key={index}
                      >
                        <MaterialTag
                          materialName={item?.material?.name}
                          textOnly={true}
                          type={item?.material?.category?.name}
                          className="col-span-2"
                        />
                        <p className="text-sm text-text-primary">
                          {formatQty(item?.actualValue, item?.actualUnit)}
                        </p>
                        <p className="text-sm text-test-primary">
                          {item.actualUnit === "PIECE"
                            ? "pcs"
                            : (item?.actualUnit).toLowerCase()}
                        </p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>

            {/* Photo evidence */}
            <Card className="flex flex-col items-start gap-3 shadow-none! new-border">
              <h3 className="font-semibold text-xs md:text-sm text-gray-600 border-b border-gray-100 pb-2 w-full">
                Photo Evidence
              </h3>
              <div className="flex flex-col items-center justify-center border border-gray-200 rounded-lg w-full overflow-hidden md:max-h-80">
                {req?.photoUrl ? (
                  <img
                    src={req?.photoUrl}
                    alt="Captured recyclables"
                    className="object-contain md:w-full md:h-full"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 my-8">
                    <CameraIcon className="w-8 stroke-gray-300" />
                    <p className="text-sm text-gray-400">No photo uploaded</p>
                  </div>
                )}
              </div>
            </Card>

            {/* Timeline */}
            <Card className="flex flex-col items-start gap-3 shadow-none! new-border">
              <h3 className="font-semibold text-xs md:text-sm text-gray-600 border-b border-gray-100 pb-2 w-full">
                Timeline
              </h3>
              <div className="flex flex-col w-full">
                {timelineEvents.map((event, i) => {
                  return (
                    <div
                      key={event?.label}
                      className={`flex flex-row gap-3 ${i < timelineEvents?.length - 1 ? "pb-4" : ""}`}
                    >
                      <div className="flex flex-col items-center">
                        <div className="w-2 h-2 rounded-full bg-accent mt-1.5" />
                        {i < timelineEvents?.length - 1 && (
                          <div className="w-px flex-1 bg-gray-200 mt-1" />
                        )}
                      </div>
                      <LabelValue
                        name={event?.label}
                        value={formatDate(event?.value)}
                      />
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Photo mismatch: only for closed requests that were visited */}
            {(status === "COLLECTED" || status === "REJECTED") && (
              <Card className="flex flex-row items-center justify-between gap-4 shadow-none! new-border">
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-medium text-gray-700">
                    Photo does not match
                  </p>
                  <p className="text-xs text-text-secondary">
                    Counts toward the resident&apos;s mismatches. You can
                    correct it if it was set by mistake.
                  </p>
                </div>
                <button
                  className={`flex items-start shrink-0 ${
                    photoMismatch
                      ? "justify-end bg-red-500/70"
                      : "justify-start bg-[#EFEFEF] dark:bg-gray-300"
                  } min-w-12 p-1 rounded-full shadow-inner duration-200 transition-all ease-out disabled:opacity-50`}
                  role="switch"
                  type="button"
                  aria-checked={photoMismatch}
                  disabled={isSavingMismatch}
                  onClick={() => handleMismatchToggle(!photoMismatch)}
                >
                  <span className="h-5 w-5 shadow rounded-full bg-white"></span>
                </button>
              </Card>
            )}

            {/* Actions */}
            {status === "REQUESTED" ? (
              <Card className="flex flex-col gap-3 items-start shadow-none! new-border">
                <h3 className="font-semibold text-xs md:text-sm text-gray-600 border-b border-gray-100 pb-2 w-full">
                  Actions
                </h3>
                <PendingActions
                  id={id}
                  variant={"detail"}
                  onSuccess={() => router.push("/collection-requests")}
                />
              </Card>
            ) : status === "APPROVED" ? (
              <Card className="flex flex-col gap-3 items-start shadow-none! new-border">
                <h3 className="font-semibold text-sm text-gray-600 border-b border-gray-100 pb-2 w-full">
                  Actions
                </h3>
                <ApprovedActions
                  id={id}
                  variant={"detail"}
                  onSuccess={() => router.push("/collection-requests")}
                />
              </Card>
            ) : status === "IN_PROGRESS" ? (
              <Card className="flex flex-col gap-3 items-start shadow-none! new-border">
                <h3 className="font-semibold text-sm text-gray-600 border-b border-gray-100 pb-2 w-full">
                  Actions
                </h3>
                <InProgressActions
                  id={id}
                  residentName={req?.user ? formatFullName(req.user) : ""}
                  estimatedValue={req?.estimatedValue}
                  estimatedUnit={req?.estimatedUnit}
                  variant={"detail"}
                  onSuccess={() => router.push("/collection-requests")}
                  material={req?.material}
                  isAssorted={req?.isAssorted}
                  categories={categoriesData?.categories}
                />
              </Card>
            ) : null}
          </div>
        )}
      </PageContent>
    </Page>
  );
}
