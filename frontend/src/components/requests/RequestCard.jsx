import { formatFullName } from "@/lib/formatFullName";
import { Card } from "../ui/Card";
import { StatusBadge } from "../ui/StatusBadge";
import { MaterialTag } from "../ui/MaterialTag";
import { formatDate } from "@/lib/formatDate";
import { Error } from "../ui/Error";
import { Empty } from "../ui/Empty";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import Image from "next/image";
import { useRouter } from "next/navigation";

export const RequestCard = ({
  data,
  status,
  selectedIds = [],
  onToggleSelect,
  isLoading,
  isError,
  handleRefetchCount,
  STATUS_TABS,
}) => {
  const router = useRouter();

  const activeTabConfig = STATUS_TABS.find((tab) => tab.label === status);

  const filteredRequest = activeTabConfig.key.includes("ALL")
    ? data
    : data?.filter((item) => activeTabConfig.key.includes(item.status));

  if (isLoading)
    return Array.from({ length: 1 }).map((_, index) => (
      <Card
        className={`flex flex-col items-start gap-3 transition-all hover:cursor-pointer hover:-translate-y-0.5 duration-200 ease-in-out shadow-none! new-border
        }`}
        key={index}
      >
        {/* Top row */}
        <div className="flex flex-row justify-between w-full">
          <div className="flex flex-row gap-2">
            <Skeleton width={90} height={93} />
            <div className="flex flex-col gap-0.5">
              <Skeleton width={110} />
              <Skeleton width={45} />
              <Skeleton width={140} />
              <Skeleton width={170} />
            </div>
          </div>
        </div>

        {/* Footer row */}
        <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100">
          <Skeleton width={130} />
        </div>
      </Card>
    ));

  if (isError) return <Error handleRefetchCount={handleRefetchCount} />;

  return (
    <>
      {filteredRequest?.length === 0 ? (
        <Empty
          text={"No items"}
          subtext={
            "There are no item in this tab yet. Please go to the Pending tab to update status of pickup requests"
          }
        />
      ) : (
        filteredRequest?.map((d) => {
          const isApproved = status === "Approved";
          const isSelected = selectedIds.includes(d.id);

          return (
            <label
              key={d.id}
              className={`block ${isApproved ? "cursor-pointer" : ""}`}
            >
              {isApproved && (
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleSelect?.(d.id)}
                  className="sr-only"
                />
              )}
              {status === "Approved" ? (
                <Card
                  className={`flex flex-col shadow-none! new-border items-start gap-3 transition-all hover:cursor-pointer hover:-translate-y-0.5 duration-200 ease-in-out ${
                    isSelected ? "bg-[#F0FAF0] dark:bg-green-50 ring-1 ring-accent" : ""
                  }`}
                >
                  {/* Top row */}
                  <div className="flex flex-row justify-between w-full">
                    <div className="flex flex-row gap-2">
                      <div className="flex flex-col items-start min-h-20 min-w-20 max-h-20 max-w-20 rounded-md overflow-hidden shrink-0">
                        <Image
                          src={d?.photoUrl}
                          width={80}
                          height={80}
                          alt="Recyclables"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <h3 className="font-semibold text-text-primary ">
                          {d?.user?.firstName
                            ? formatFullName(d?.user)
                            : d?.user?.phoneNumber}
                        </h3>
                        {d?.user?.sitio?.name && (
                          <p className="text-xs text-gray-500">
                            {d?.user?.sitio?.name}
                          </p>
                        )}
                        <p className="text-xs text-gray-500">
                          {d?.isAssorted === true
                            ? "Assorted"
                            : d?.material?.name}
                        </p>
                        <p className="text-xs text-gray-400 text-nowrap">
                          Estimated value:{" "}
                          <span className="font-medium text-gray-600 lowercase">
                            {d?.estimatedValue}{" "}
                            {d?.estimatedUnit === "PIECE"
                              ? "pcs"
                              : d?.estimatedUnit}
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      {status === "ALL" && <StatusBadge type={d?.status} />}
                      <MaterialTag
                        type={d.material?.category?.name ?? "Assorted"}
                      />
                    </div>
                  </div>

                  {/* Footer row */}
                  <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100">
                    <p className="text-xs text-gray-400">
                      {formatDate(d?.createdAt)}
                    </p>
                    <button
                      className="text-xs text-gray-600 font-medium new-border px-3 py-1.5 rounded-xl"
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/collection-requests/${d?.id}`);
                      }}
                    >
                      View Details
                    </button>
                  </div>
                </Card>
              ) : (
                <Card
                  className={`flex flex-col items-start gap-3 shadow-none! new-border transition-all hover:cursor-pointer hover:-translate-y-0.5 duration-200 ease-in-out ${
                    isSelected ? "bg-[#F0FAF0] dark:bg-green-50 ring-1 ring-accent" : ""
                  }`}
                  handleClick={() =>
                    router.push(`/collection-requests/${d?.id}`)
                  }
                >
                  {/* Top row */}
                  <div className="flex flex-row justify-between w-full">
                    <div className="flex flex-row gap-2">
                      <div className="flex flex-col items-start min-h-20 min-w-20 max-h-20 max-w-20 rounded-md overflow-hidden shrink-0">
                        <Image
                          src={d?.photoUrl}
                          width={80}
                          height={80}
                          alt="Recyclables"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <h3 className="font-semibold text-text-primary ">
                          {d?.user?.firstName
                            ? formatFullName(d?.user)
                            : d?.user?.phoneNumber}
                        </h3>
                        {d?.user?.sitio?.name && (
                          <p className="text-xs text-gray-500">
                            {d?.user?.sitio?.name}
                          </p>
                        )}
                        <p className="text-xs text-gray-500">
                          {d?.isAssorted === true
                            ? "Assorted"
                            : d?.material?.name}
                        </p>
                        <p className="text-xs text-gray-400 text-nowrap">
                          Estimated value:{" "}
                          <span className="font-medium text-gray-600 lowercase">
                            {d?.estimatedValue}{" "}
                            {d?.estimatedUnit === "PIECE"
                              ? "pcs"
                              : d?.estimatedUnit}
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      {status === "ALL" && <StatusBadge type={d?.status} />}
                      <MaterialTag
                        type={
                          d?.isAssorted === true
                            ? "Assorted"
                            : d.material?.category?.name
                        }
                      />
                    </div>
                  </div>

                  {/* Footer row */}
                  <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100">
                    <p className="text-xs text-gray-400">
                      {formatDate(d?.createdAt)}
                    </p>
                  </div>
                </Card>
              )}
            </label>
          );
        })
      )}
    </>
  );
};
