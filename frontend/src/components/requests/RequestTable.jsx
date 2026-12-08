import { formatFullName } from "@/lib/formatFullName";
import { Inter } from "next/font/google";
import { StatusBadge } from "../ui/StatusBadge";
import { PendingActions } from "./actions/PendingActions";
import { ApprovedActions } from "./actions/ApprovedActions";
import { Card } from "../ui/Card";
import { InProgressActions } from "./actions/InProgressActions";
import { formatDate } from "@/lib/formatDate";
import { useRouter } from "next/navigation";
import { Spinner } from "../ui/Spinner";
import { Empty } from "../ui/Empty";
import { Error } from "../ui/Error";
import { MaterialTag } from "../ui/MaterialTag";
import { HoverPortal } from "../ui/HoverReveal";
import Image from "next/image";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const RequestTable = ({
  data,
  status,
  selectedIds = [],
  onToggleSelect,
  handleBatchCollection,
  handleRefetchCount,
  isLoading,
  isError,
  categories,
  STATUS_TABS,
}) => {
  const router = useRouter();

  const tableConfig = {
    All: [
      {
        header: "Household",
        render: (data) => (
          <p className="font-semibold text-text-primary">
            {data?.user?.firstName
              ? formatFullName(data?.user)
              : data?.user?.phoneNumber}
          </p>
        ),
      },
      {
        header: "Sitio",
        render: (data) => (
          <p className="text-gray-600">{data?.user?.sitio?.name ?? "—"}</p>
        ),
      },
      {
        header: "Materials",
        render: (data) => (
          <HoverPortal
            content={
              <Image
                src={data?.photoUrl}
                width={200}
                height={250}
                alt="Recyclable materials"
                priority
                className="rounded-xl"
              />
            }
          >
            <div className="flex  items-center">
              {data?.isAssorted === true ? (
                <MaterialTag
                  materialName={"Assorted"}
                  type={"Assorted"}
                  textOnly={true}
                />
              ) : (
                <MaterialTag
                  materialName={data?.material?.name}
                  type={data?.material?.category?.name}
                  textOnly={true}
                />
              )}
            </div>
          </HoverPortal>
        ),
      },
      {
        header: "Value",
        render: (data) => (
          <p className="text-gray-600">
            {`${data?.estimatedValue} ${data?.estimatedUnit === "PIECE" ? "pcs" : data?.estimatedUnit?.toLowerCase()}`}
          </p>
        ),
      },
      {
        header: "Status",
        render: (data) => <StatusBadge type={data?.status} />,
      },
      {
        header: "Date Requested",
        render: (data) => (
          <p className="text-gray-600">{formatDate(data?.createdAt)}</p>
        ),
      },
      {
        header: "Action",
        render: (data) => (
          <div className="flex items-center justify-start flex-row gap-3">
            <button
              className="text-accent hover:underline"
              onClick={() => {
                router.push(`/collection-requests/${data?.id}`);
              }}
            >
              {data?.status !== "REQUESTED" &&
              data?.status !== "APPROVED" &&
              data?.status !== "IN_PROGRESS"
                ? "View Details"
                : "View"}
            </button>
            {data?.status === "REQUESTED" ? (
              <PendingActions
                id={data?.id}
                onSuccess={() => handleRefetchCount()}
              />
            ) : data?.status === "APPROVED" ? (
              <ApprovedActions
                id={data?.id}
                onSuccess={() => handleRefetchCount()}
              />
            ) : data?.status === "IN_PROGRESS" ? (
              <InProgressActions
                id={data?.id}
                residentName={data?.user ? formatFullName(data.user) : ""}
                estimatedValue={data?.estimatedValue}
                estimatedUnit={data?.estimatedUnit}
                isAssorted={data?.isAssorted}
                material={data?.material}
                onSuccess={() => handleRefetchCount()}
                categories={categories}
              />
            ) : (
              <></>
            )}
          </div>
        ),
      },
    ],
    Pending: [
      {
        header: "Household",
        render: (data) => (
          <p className="font-semibold text-text-primary">
            {data?.user?.firstName
              ? formatFullName(data?.user)
              : data?.user?.phoneNumber}
          </p>
        ),
      },
      {
        header: "Sitio",
        render: (data) => (
          <p className="text-gray-600">{data?.user?.sitio?.name ?? "—"}</p>
        ),
      },
      {
        header: "Materials",
        render: (data) => (
          <HoverPortal
            content={
              <Image
                src={data?.photoUrl}
                width={200}
                height={250}
                alt="Recyclable materials"
                loading="lazy"
                className="rounded-xl"
              />
            }
          >
            <div className="flex items-center">
              {data?.isAssorted === true ? (
                <MaterialTag
                  materialName={"Assorted"}
                  type={"Assorted"}
                  textOnly={true}
                />
              ) : (
                <MaterialTag
                  materialName={data?.material?.name}
                  type={data?.material?.category?.name}
                  textOnly={true}
                />
              )}
            </div>
          </HoverPortal>
        ),
      },
      {
        header: "Estimated Value",
        render: (data) => (
          <p className="text-gray-600">
            {`${data?.estimatedValue} ${data?.estimatedUnit === "PIECE" ? "pcs" : data?.estimatedUnit?.toLowerCase()}`}
          </p>
        ),
      },
      {
        header: "Date Requested",
        render: (data) => (
          <p className="text-gray-600">{formatDate(data?.createdAt)}</p>
        ),
      },
      {
        header: "Action",
        render: (data) => (
          <div className="flex items-center justify-start flex-row gap-3">
            <button
              className="text-accent hover:underline"
              onClick={() => {
                router.push(`/collection-requests/${data?.id}`);
              }}
            >
              View
            </button>
            <PendingActions
              id={data?.id}
              onSuccess={() => handleRefetchCount()}
            />
          </div>
        ),
      },
    ],
    Approved: [
      {
        header: "Select",
        render: (data) => (
          <input
            type="checkbox"
            checked={selectedIds.includes(data?.id)}
            onChange={() => onToggleSelect?.(data?.id)}
          />
        ),
      },

      {
        header: "Household",
        render: (data) => (
          <p className="font-semibold text-text-primary">
            {data?.user?.firstName
              ? formatFullName(data?.user)
              : data?.user?.phoneNumber}
          </p>
        ),
      },
      {
        header: "Sitio",
        render: (data) => (
          <p className="text-gray-600">{data?.user?.sitio?.name ?? "—"}</p>
        ),
      },
      {
        header: "Materials",
        render: (data) => (
          <HoverPortal
            content={
              <Image
                src={data?.photoUrl}
                width={200}
                height={250}
                alt="Recyclable materials"
                loading="lazy"
                className="rounded-xl"
              />
            }
          >
            <div className="flex items-center">
              {data?.isAssorted === true ? (
                <MaterialTag
                  materialName={"Assorted"}
                  type={"Assorted"}
                  textOnly={true}
                />
              ) : (
                <MaterialTag
                  materialName={data?.material?.name}
                  type={data?.material?.category?.name}
                  textOnly={true}
                />
              )}
            </div>
          </HoverPortal>
        ),
      },
      {
        header: "Estimated Value",
        render: (data) => (
          <p className="text-gray-600">
            {`${data?.estimatedValue} ${data?.estimatedUnit === "PIECE" ? "pcs" : data?.estimatedUnit?.toLowerCase()}`}
          </p>
        ),
      },
      {
        header: "Pickup Schedule",
        render: (data) => (
          <StatusBadge
            type={data?.isScheduled ? "SCHEDULED" : "NOT_SCHEDULED"}
          />
        ),
      },
      {
        header: "Date Approved",
        render: (data) => (
          <p className="text-gray-600">{formatDate(data?.approvedAt)}</p>
        ),
      },
      {
        header: "Action",
        render: (data) => (
          <div className="flex items-center justify-start flex-row gap-3">
            <button
              className="text-accent hover:underline"
              onClick={() => router.push(`/collection-requests/${data?.id}`)}
            >
              View
            </button>
            <ApprovedActions
              id={data?.id}
              onSuccess={() => handleRefetchCount()}
            />
          </div>
        ),
      },
    ],
    "In Progress": [
      {
        header: "Household",
        render: (data) => (
          <p className="font-semibold text-text-primary">
            {data?.user?.firstName
              ? formatFullName(data?.user)
              : data?.user?.phoneNumber}
          </p>
        ),
      },
      {
        header: "Sitio",
        render: (data) => (
          <p className="text-gray-600">{data?.user?.sitio?.name ?? "—"}</p>
        ),
      },
      {
        header: "Materials",
        render: (data) => (
          <HoverPortal
            content={
              <Image
                src={data?.photoUrl}
                width={200}
                height={250}
                alt="Recyclable materials"
                loading="lazy"
                className="rounded-xl"
              />
            }
          >
            <div className="flex items-center">
              {data?.isAssorted === true ? (
                <MaterialTag
                  materialName={"Assorted"}
                  type={"Assorted"}
                  textOnly={true}
                />
              ) : (
                <MaterialTag
                  materialName={data?.material?.name}
                  type={data?.material?.category?.name}
                  textOnly={true}
                />
              )}
            </div>
          </HoverPortal>
        ),
      },

      {
        header: "Estimated Value",
        render: (data) => (
          <p className="text-gray-600">
            {`${data?.estimatedValue} ${data?.estimatedUnit === "PIECE" ? "pcs" : data?.estimatedUnit?.toLowerCase()}`}
          </p>
        ),
      },
      {
        header: "Pickup Schedule",
        render: (data) => (
          <StatusBadge
            type={data?.isScheduled ? "SCHEDULED" : "NOT_SCHEDULED"}
          />
        ),
      },
      {
        header: "Date Approved",
        render: (data) => (
          <p className="text-gray-600">{formatDate(data?.approvedAt)}</p>
        ),
      },
      {
        header: "Action",
        render: (data) => (
          <div className="flex items-center justify-start flex-row gap-3">
            <button
              className="text-accent hover:underline"
              onClick={() => router.push(`/collection-requests/${data?.id}`)}
            >
              View
            </button>
            <InProgressActions
              id={data?.id}
              residentName={data?.user ? formatFullName(data.user) : ""}
              estimatedValue={data?.estimatedValue}
              estimatedUnit={data?.estimatedUnit}
              isAssorted={data?.isAssorted}
              material={data?.material}
              onSuccess={() => handleRefetchCount()}
              categories={categories}
            />
          </div>
        ),
      },
    ],
    Collected: [
      {
        header: "Household",
        render: (data) => (
          <p className="font-semibold text-text-primary">
            {data?.user?.firstName
              ? formatFullName(data?.user)
              : data?.user?.phoneNumber}
          </p>
        ),
      },
      {
        header: "Sitio",
        render: (data) => (
          <p className="text-gray-600">{data?.user?.sitio?.name ?? "—"}</p>
        ),
      },
      {
        header: "Materials",
        render: (data) => (
          <HoverPortal
            content={
              <Image
                src={data?.photoUrl}
                width={200}
                height={250}
                alt="Recyclable materials"
                loading="lazy"
                className="rounded-xl"
              />
            }
          >
            <div className="flex items-center">
              {data?.isAssorted === true ? (
                <MaterialTag
                  materialName={"Assorted"}
                  type={"Assorted"}
                  textOnly={true}
                />
              ) : (
                <MaterialTag
                  materialName={data?.material?.name}
                  type={data?.material?.category?.name}
                  textOnly={true}
                />
              )}
            </div>
          </HoverPortal>
        ),
      },

      {
        header: "Estimated Value",
        render: (data) => (
          <p className="text-gray-600">
            {`${data?.estimatedValue} ${data?.estimatedUnit === "PIECE" ? "pcs" : data?.estimatedUnit?.toLowerCase()}`}
          </p>
        ),
      },
      {
        header: "Date Collected",
        render: (data) => (
          <p className="text-gray-600">{formatDate(data?.collectedAt)}</p>
        ),
      },
      {
        header: "Action",
        render: (data) => (
          <div className="flex items-center justify-start">
            <button
              className="text-accent hover:underline"
              onClick={() => router.push(`/collection-requests/${data?.id}`)}
            >
              View Details
            </button>
          </div>
        ),
      },
    ],
    Rejected: [
      {
        header: "Household",
        render: (data) => (
          <p className="font-semibold text-text-primary">
            {data?.user?.firstName
              ? formatFullName(data?.user)
              : data?.user?.phoneNumber}
          </p>
        ),
      },
      {
        header: "Sitio",
        render: (data) => (
          <p className="text-gray-600">{data?.user?.sitio?.name ?? "—"}</p>
        ),
      },
      {
        header: "Material Name",
        render: (data) => (
          <HoverPortal
            content={
              <Image
                src={data?.photoUrl}
                width={200}
                height={250}
                alt="Recyclable materials"
                loading="lazy"
                className="rounded-xl"
              />
            }
          >
            <div className="flex items-center">
              {data?.isAssorted === true ? (
                <MaterialTag
                  materialName={"Assorted"}
                  type={"Assorted"}
                  textOnly={true}
                />
              ) : (
                <MaterialTag
                  materialName={data?.material?.name}
                  type={data?.material?.category?.name}
                  textOnly={true}
                />
              )}
            </div>
          </HoverPortal>
        ),
      },

      {
        header: "Estimated Value",
        render: (data) => (
          <p className="text-gray-600">
            {`${data?.estimatedValue} ${data?.estimatedUnit === "PIECE" ? "pcs" : data?.estimatedUnit?.toLowerCase()}`}{" "}
          </p>
        ),
      },
      {
        header: "Rejection Reason",
        render: (data) => (
          <p className="text-gray-600">{data?.rejectionReason}</p>
        ),
      },
      {
        header: "Date Rejected",
        render: (data) => (
          <p className="text-gray-600">{formatDate(data?.rejectedAt)}</p>
        ),
      },
      {
        header: "Action",
        render: (data) => (
          <div className="flex items-center justify-start">
            <button
              className="text-accent hover:underline"
              onClick={() => router.push(`/collection-requests/${data?.id}`)}
            >
              View Details
            </button>
          </div>
        ),
      },
    ],
    Closed: [
      {
        header: "Household",
        render: (data) => (
          <p className="font-semibold text-text-primary">
            {data?.user?.firstName
              ? formatFullName(data?.user)
              : data?.user?.phoneNumber}
          </p>
        ),
      },
      {
        header: "Sitio",
        render: (data) => (
          <p className="text-gray-600">{data?.user?.sitio?.name ?? "—"}</p>
        ),
      },
      {
        header: "Materials",
        render: (data) => (
          <HoverPortal
            content={
              <Image
                src={data?.photoUrl}
                width={200}
                height={250}
                alt="Recyclable materials"
                loading="lazy"
                className="rounded-xl"
              />
            }
          >
            <div className="flex items-center">
              {data?.isAssorted === true ? (
                <MaterialTag
                  materialName={"Assorted"}
                  type={"Assorted"}
                  textOnly={true}
                />
              ) : (
                <MaterialTag
                  materialName={data?.material?.name}
                  type={data?.material?.category?.name}
                  textOnly={true}
                />
              )}
            </div>
          </HoverPortal>
        ),
      },

      {
        header: "Estimated Value",
        render: (data) => (
          <p className="text-gray-600">
            {`${data?.estimatedValue} ${data?.estimatedUnit === "PIECE" ? "pcs" : data?.estimatedUnit?.toLowerCase()}`}{" "}
          </p>
        ),
      },
      {
        header: "Status",
        render: (data) => <StatusBadge type={data?.status} />,
      },
      {
        header: "Date Closed",
        render: (data) => (
          <p className="text-gray-600">{formatDate(data?.closedAt)}</p>
        ),
      },
      {
        header: "Action",
        render: (data) => (
          <div className="flex items-center justify-start">
            <button
              className="text-accent hover:underline"
              onClick={() => router.push(`/collection-requests/${data?.id}`)}
            >
              View Details
            </button>
          </div>
        ),
      },
    ],
  };

  // Hide the Sitio column when none of the residents has a sitio
  const hasSitio = data?.some((req) => req?.user?.sitio);
  const columns = tableConfig[status]?.filter(
    (col) => col.header !== "Sitio" || hasSitio,
  );

  const activeTabConfig = STATUS_TABS.find((tab) => tab.label === status);

  const filteredRequest = activeTabConfig.key.includes("ALL")
    ? data
    : data?.filter((item) => activeTabConfig.key.includes(item.status));

  return (
    <Card
      className={`${inter.className} hidden md:flex md:flex-col px-8  overflow-x-auto md:gap-3 md:items-start shadow-none! new-border`}
    >
      <table className="w-full text-sm border-collapse text-nowrap">
        <thead className="border-b border-[#E6EFF5] dark:border-border">
          <tr className="">
            {columns?.map((col) => (
              <th
                className="font-medium p-4 text-start text-gray-500"
                key={col.header}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100">
          {isLoading && (
            <tr className="max-w-md">
              <td className="text-center" colSpan={9}>
                <Spinner />
              </td>
            </tr>
          )}
          {isError && (
            <tr className="max-w-md">
              <td className="text-center" colSpan={9}>
                <Error handleRefetchCount={handleRefetchCount} />
              </td>
            </tr>
          )}
          {filteredRequest?.length === 0 ? (
            <tr className="max-w-md">
              <td className="text-center" colSpan={9}>
                <Empty
                  text={"No items"}
                  subtext={
                    "There are no item in this tab yet. Please go to the Pending tab to update status of pickup requests"
                  }
                />
              </td>
            </tr>
          ) : (
            filteredRequest?.map((req) => (
              <tr
                className={`text-start hover:bg-bg transition-all transform ${isLoading && "hidden"}`}
                key={req.id}
              >
                {columns?.map((col) => (
                  <td key={col.header} className="p-4">
                    {col.render(req)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </Card>
  );
};
