"use client";

import { Modal } from "@/components/ui/Modal";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";

// One confirmation dialog for critical actions. Put what will happen in
// children. tone "danger" gives a red confirm button, anything else the normal
// one. isLoading blocks a second tap while the request is running.
export const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  subtitle,
  confirmLabel = "Confirm",
  cancelLabel = "Go Back",
  tone = "default",
  isLoading = false,
  disabled = false,
  children,
}) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    onConfirm={onConfirm}
    title={title}
    subtitle={subtitle}
    icon={<ExclamationTriangleIcon className="w-6 stroke-accent" />}
    confirmLabel={isLoading ? "Please wait..." : confirmLabel}
    cancelLabel={cancelLabel}
    confirmClassName={tone === "danger" ? "gradient-button-red" : "gradient-button"}
    confirmDisabled={isLoading || disabled}
    modalClassName="lg:min-w-[40%] lg:max-w-[40%]"
  >
    {children}
  </Modal>
);
