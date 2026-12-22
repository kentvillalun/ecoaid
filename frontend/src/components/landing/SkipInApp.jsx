"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export const SkipInApp = () => {
  const router = useRouter();

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) {
      router.replace("/login");
    }
  }, [router]);

  return null;
};
