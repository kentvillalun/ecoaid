"use client";

import { createPortal } from "react-dom";
import { Modal } from "@/components/ui/Modal";
import { MegaphoneIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";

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
  const { makeRequest } = useMutation();
  if (!isOpen) return null;

  const trimmedTitle = title.trim();
  const trimmedContent = content.trim();

  const handleSubmit = async () => {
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
      toast.error("Announcement creation failed");
    }
  };

  const resetModal = () => {
    setTitle("");
    setCategory(null);
    setContent("");
    setTitleError(null);
    setCategoryError(null);
    setContentError(null);
    setIsCreateModalOpen(false);
  };

  return createPortal(
    <Modal
      isOpen={isOpen}
      onClose={() => resetModal()}
      icon={<MegaphoneIcon className="w-6 stroke-accent" />}
      title="Create Announcement"
      subtitle="Publish a new announcement to residents"
      confirmLabel="Publish"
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
}
