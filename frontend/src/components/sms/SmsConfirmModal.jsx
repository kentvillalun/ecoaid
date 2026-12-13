"use client";

import { createPortal } from "react-dom";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Spinner } from "@/components/ui/Spinner";
import { useFetch } from "@/hooks/useFetch";
import { useMutation } from "@/hooks/useMutation";
import { lastSentText } from "@/lib/sms";

export const SmsConfirmModal = ({ kind, targetId, onClose, onSent }) => {
  const { data, isError } = useFetch({
    url: `/api/sms/preview?kind=${kind}&targetId=${targetId}`,
  });
  const { makeRequest, errorMessageRef, isLoading } = useMutation();

  const count = data?.recipientCount ?? 0;

  const handleSend = async () => {
    if (isLoading || count === 0) return;

    const success = await makeRequest({
      url: "/api/sms/send",
      body: { kind, targetId },
    });

    if (success) {
      toast.success("Sending started. See SMS history for the result.");
      onSent();
      onClose();
    } else {
      toast.error(errorMessageRef.current ?? "Sending the text failed");
    }
  };

  return createPortal(
    <ConfirmModal
      isOpen={true}
      title={"Send this text?"}
      subtitle={"SMS credits are used for every resident"}
      confirmLabel={count > 0 ? `Send to ${count}` : "Send"}
      isLoading={isLoading}
      disabled={count === 0}
      onClose={() => !isLoading && onClose()}
      onConfirm={handleSend}
    >
      <div className="p-6 flex flex-col gap-3 text-sm text-gray-600">
        {isError ? (
          <p>The text can&apos;t be prepared right now. Close this and try again.</p>
        ) : !data ? (
          <Spinner />
        ) : (
          <>
            <p className="rounded-lg bg-gray-50 p-3 text-text-primary wrap-break-word">
              {data.message}
            </p>
            {count === 0 ? (
              <p>No resident can receive this text right now.</p>
            ) : (
              <p>
                To <span className="font-semibold text-text-primary">{count}</span>{" "}
                {count === 1 ? "resident" : "residents"}, about{" "}
                <span className="font-semibold text-text-primary">{data.credits}</span>{" "}
                SMS {data.credits === 1 ? "credit" : "credits"}.
                {kind === "REWARD" && " Each resident sees their own name and points."}
              </p>
            )}
            {data.lastSent && (
              <p className="text-red-600">
                Already sent. {lastSentText(data.lastSent)}. Sending again uses credits again.
              </p>
            )}
          </>
        )}
      </div>
    </ConfirmModal>,
    document.body,
  );
};
