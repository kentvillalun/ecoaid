"use client";

import { useState } from "react";

// src is null when there is no logo or its image fails to load
export const useLogo = (url) => {
  const [failedUrl, setFailedUrl] = useState(null);

  // ask Cloudinary for a small copy, so nobody downloads the full upload
  const small = url?.replace("/upload/", "/upload/c_limit,w_320,q_auto,f_auto/");

  return {
    src: url && url !== failedUrl ? small : null,
    onError: () => setFailedUrl(url),
  };
};
