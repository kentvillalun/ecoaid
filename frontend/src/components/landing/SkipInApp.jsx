"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// The landing page is for visitors. Apps installed before the start page was
// set to /login still open at "/", so send them on.
export const SkipInApp = () => {
  const router = useRouter();

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) {
      router.replace("/login");
    }
  }, [router]);

  return null;
};
