// the browser uploads to Cloudinary and sends us the link; null removes the logo
export const isValidLogoUrl = (value) =>
  value === null ||
  (typeof value === "string" &&
    value.length <= 500 &&
    value.startsWith("https://res.cloudinary.com/"));
