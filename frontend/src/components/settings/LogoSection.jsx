"use client";

import { useContext, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { PhotoIcon, ArrowUpTrayIcon } from "@heroicons/react/24/outline";
import { DrawerContext } from "@/app/(barangay)/BarangayLayoutClient";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useMutation } from "@/hooks/useMutation";
import { useLogo } from "@/hooks/useLogo";

const MAX_BYTES = 2 * 1024 * 1024;
const FILE_TYPES = ["image/png", "image/jpeg", "image/webp"];

export const LogoSection = () => {
  const { barangay, refreshBarangay } = useContext(DrawerContext);
  const logo = useLogo(barangay?.logoUrl);
  const { makeRequest, errorMessageRef } = useMutation();
  const [isSaving, setIsSaving] = useState(false);
  const [isRemoveOpen, setIsRemoveOpen] = useState(false);
  const fileInputRef = useRef(null);

  const hasLogo = Boolean(barangay?.logoUrl);
  const openPicker = () => fileInputRef.current?.click();

  const saveLogo = async (logoUrl, successMessage) => {
    const success = await makeRequest({
      url: "/api/settings/logo",
      method: "PATCH",
      body: { logoUrl },
    });

    toast.dismiss();
    if (!success) {
      return toast.error(errorMessageRef.current ?? "Saving the logo failed");
    }

    toast.success(successMessage);
    refreshBarangay();
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    // so choosing the same file again still works after a failure
    event.target.value = "";
    if (!file) return;

    if (!FILE_TYPES.includes(file.type)) {
      return toast.error("Choose a PNG, JPG or WebP image");
    }
    if (file.size > MAX_BYTES) {
      return toast.error("The image must be 2 MB or smaller");
    }

    setIsSaving(true);
    toast.loading("Uploading logo...");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append(
        "upload_preset",
        process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET,
      );

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
        { method: "POST", body: formData },
      );
      const data = await response.json();

      if (!response.ok) {
        toast.dismiss();
        toast.error("Logo not uploaded. Please try again");
      } else {
        await saveLogo(data.secure_url, "Logo saved");
      }
    } catch {
      toast.dismiss();
      toast.error("Logo not uploaded. Please try again");
    }
    setIsSaving(false);
  };

  const handleRemove = async () => {
    if (isSaving) return;

    setIsSaving(true);
    await saveLogo(null, "Logo removed");
    setIsSaving(false);
    setIsRemoveOpen(false);
  };

  return (
    <section className="flex flex-col gap-3">
      <SectionHeader
        title="Barangay logo"
        noButton
        subtitle="Shown to your staff and residents"
        icon={<PhotoIcon className="w-6 stroke-accent" />}
      />

      <input
        type="file"
        className="hidden"
        accept={FILE_TYPES.join(",")}
        ref={fileInputRef}
        onChange={handleFile}
      />

      <div className="w-full max-w-md self-center flex flex-col gap-3">
        <button
          type="button"
          className="w-full min-h-70 rounded-2xl border-6 border-dashed border-gray-200 flex flex-col items-center justify-center text-center p-6 hover:cursor-pointer disabled:opacity-50"
          onClick={openPicker}
          disabled={isSaving}
        >
          {logo.src ? (
            <img
              src={logo.src}
              onError={logo.onError}
              alt={`${barangay.name} logo`}
              className="w-40 h-40 rounded-full bg-white object-contain"
            />
          ) : (
            <>
              <ArrowUpTrayIcon className="h-20 stroke-gray-300" />
              <p className="font-medium text-gray-500 text-lg">
                Upload your barangay logo
              </p>
              <p className="text-gray-400 text-sm">
                Tap to choose a PNG, JPG or WebP, up to 2 MB
              </p>
            </>
          )}
        </button>

        {hasLogo && (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              className="text-gray-600 p-3 rounded-xl text-sm new-border bg-surface hover:cursor-pointer disabled:opacity-50"
              onClick={() => setIsRemoveOpen(true)}
              disabled={isSaving}
            >
              Remove logo
            </button>
            <button
              type="button"
              className="gradient-button text-white p-3 rounded-xl text-sm new-border hover:cursor-pointer disabled:opacity-50"
              onClick={openPicker}
              disabled={isSaving}
            >
              Replace logo
            </button>
          </div>
        )}
      </div>

      {isRemoveOpen &&
        createPortal(
          <ConfirmModal
            isOpen={true}
            title="Remove the logo?"
            subtitle="Staff and residents will no longer see it."
            confirmLabel="Remove"
            tone="danger"
            isLoading={isSaving}
            onClose={() => !isSaving && setIsRemoveOpen(false)}
            onConfirm={handleRemove}
          />,
          document.body,
        )}
    </section>
  );
};
