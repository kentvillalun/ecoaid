"use client";

import { createPortal } from "react-dom";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/formatDate";
import { MegaphoneIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";

// same colors and labels the resident announcements page uses
const CATEGORY_COLORS = {
  EVENT: "bg-blue-50 text-blue-700",
  REMINDER: "bg-yellow-50 text-yellow-700",
  GENERAL: "bg-gray-100 text-gray-600",
  NOTICE: "bg-purple-50 text-purple-700",
  ALERT: "bg-red-50 text-red-700",
};

const CATEGORY_LABELS = {
  EVENT: "Event",
  REMINDER: "Reminder",
  GENERAL: "General",
  NOTICE: "Notice",
  ALERT: "Alert",
};

export function CreateAnnouncementModal({
  isOpen,
  setIsCreateModalOpen,
  handleRefetchCount,
}) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(null);
  const [content, setContent] = useState("");
  const [titleError, setTitleError] = useState(null);
  const [categoryError, setCategoryError] = useState(null);
  const [contentError, setContentError] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const { makeRequest, errorMessageRef, isLoading } = useMutation();
  if (!isOpen) return null;

  const trimmedTitle = title.trim();
  const trimmedContent = content.trim();

  // checks the form, then shows the preview. Nothing is posted yet.
  const handleSubmit = () => {
    let hasError = false;

    if (!trimmedTitle) {
      setTitleError("Title is required");
      hasError = true;
    } else {
      setTitleError(null);
    }

    if (!category || category === "") {
      setCategoryError("Category is required");
      hasError = true;
    } else {
      setCategoryError(null);
    }

    if (!trimmedContent) {
      setContentError("Content is required");
      hasError = true;
    } else {
      setContentError(null);
    }

    if (hasError) return;

    setIsConfirming(true);
  };

  const handlePublish = async () => {
    if (isLoading) return;
    toast.loading("Creating announcement");

    const success = await makeRequest({
      url: "/api/announcements",
      body: {
        title: trimmedTitle,
        category,
        content: trimmedContent,
      },
    });

    if (success) {
      toast.dismiss();
      toast.success("Announcement created");
      resetModal();
      handleRefetchCount();
    } else {
      toast.dismiss();
      setIsConfirming(false);
      toast.error(
        errorMessageRef.current ?? "Announcement creation failed",
      );
    }
  };

  const resetModal = () => {
    setTitle("");
    setCategory(null);
    setContent("");
    setTitleError(null);
    setCategoryError(null);
    setContentError(null);
    setIsConfirming(false);
    setIsCreateModalOpen(false);
  };

  const main = createPortal(
    <Modal
      isOpen={isOpen}
      onClose={() => resetModal()}
      icon={<MegaphoneIcon className="w-6 stroke-accent" />}
      title="Create Announcement"
      subtitle="Publish a new announcement to residents"
      confirmLabel="Preview"
      confirmClassName="gradient-button"
      onConfirm={() => handleSubmit()}
    >
      <div className="p-6 flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4">
          {/* Title */}
          <div className="flex flex-col gap-1">
            <label className="label">
              Title <span className="text-red-500">*</span>
            </label>
            <div className="input flex items-center mb-0">
              <input
                type="text"
                className="w-full outline-none"
                placeholder="Community Cleanup Drive"
                required
                onChange={(e) => {
                  setTitle(e.target.value);
                  setTitleError(null);
                }}
              />
            </div>
            {titleError && <p className="text-xs text-red-400">{titleError}</p>}
          </div>

          {/* Category */}
          <div className="flex flex-col gap-1">
            <label className="label">
              Category <span className="text-red-500">*</span>
            </label>
            <div className="input flex items-center mb-0">
              <select
                className="w-full outline-none"
                defaultValue=""
                onChange={(e) => {
                  setCategory(e.target.value);
                  setCategoryError(null);
                }}
              >
                <option value="" hidden disabled>
                  Choose a category
                </option>
                <option value="GENERAL">General</option>
                <option value="EVENT">Event</option>
                <option value="REMINDER">Reminder</option>
                <option value="NOTICE">Notice</option>
                <option value="ALERT">Alert</option>
              </select>
            </div>
            {categoryError && (
              <p className="text-xs text-red-400">{categoryError}</p>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-col gap-1">
          <label className="label">
            Content <span className="text-red-500">*</span>
          </label>
          <div className="input flex items-start mb-0 max-h-none">
            <textarea
              className="w-full outline-none"
              rows={4}
              placeholder="Write the announcement details..."
              required
              onChange={(e) => {
                setContent(e.target.value);
                setContentError(null);
              }}
            />
          </div>
          {contentError && (
            <p className="text-xs text-red-400">{contentError}</p>
          )}
        </div>
      </div>
    </Modal>,
    document.body,
  );

  const summary =
    isConfirming &&
    createPortal(
      <ConfirmModal
        isOpen={true}
        title={"Publish this announcement?"}
        subtitle={"This is how residents will see it"}
        confirmLabel={"Publish"}
        cancelLabel={"Go Back"}
        isLoading={isLoading}
        onClose={() => !isLoading && setIsConfirming(false)}
        onConfirm={handlePublish}
      >
        <div className="p-6 flex flex-col gap-4">
          <Card className="flex flex-col items-start gap-2 shadow-none! new-border">
            <div className="flex flex-row items-center justify-between w-full gap-2">
              <Badge
                label={CATEGORY_LABELS[category]}
                color={CATEGORY_COLORS[category]}
              />
              <p className="text-xs text-gray-400">
                {formatDate(new Date())}
              </p>
            </div>
            <p className="font-bold text-text-primary">{trimmedTitle}</p>
            <p className="text-sm text-gray-600">{trimmedContent}</p>
          </Card>
          <p className="text-xs text-gray-500">
            Every verified resident can see it right away. Announcements can't
            be edited after posting, only deleted.
          </p>
        </div>
      </ConfirmModal>,
      document.body,
    );

  return (
    <>
      {main}
      {summary}
    </>
  );
}
