// Plain string methods only, no regular expressions.

// Every kind of whitespace (tab, line break, non-breaking space) becomes one space.
export const cleanText = (text) =>
  Array.from(String(text ?? ""))
    .map((char) => (char.trim() === "" ? " " : char))
    .join("")
    .split(" ")
    .filter(Boolean)
    .join(" ");

// For multi-line text: keeps line breaks, but at most one blank line in a row.
export const cleanParagraph = (text) => {
  const lines = String(text ?? "").split("\n").map(cleanText);

  return lines
    .filter((line, i) => line !== "" || (i > 0 && lines[i - 1] !== ""))
    .join("\n")
    .trim();
};

const capitalize = (word) => word.charAt(0).toUpperCase() + word.slice(1);

// "mary-ann o'brien" becomes "Mary-Ann O'Brien"
export const cleanName = (name) =>
  cleanText(name)
    .toLowerCase()
    .split(" ")
    .map((word) =>
      word
        .split("-")
        .map((part) => part.split("'").map(capitalize).join("'"))
        .join("-"),
    )
    .join(" ");

const NO_MIDDLE_NAME = ["na", "none", "n/a"];

export const cleanMiddleName = (name) => {
  const cleaned = cleanName(name);

  return NO_MIDDLE_NAME.includes(cleaned.toLowerCase()) ? "NA" : cleaned;
};

// "+63 917 123-4567" becomes "09171234567", the one format saved in the database
export const cleanPhone = (phone) => {
  const digits = Array.from(String(phone ?? ""))
    .filter((char) => char.trim() !== "" && char !== "-")
    .join("");

  if (digits.startsWith("+63")) return `0${digits.slice(3)}`;
  if (digits.startsWith("63") && digits.length === 12) return `0${digits.slice(2)}`;
  return digits;
};

// call it on a cleaned phone: 11 digits, starting with 09
export const isPhone = (phone) =>
  phone.length === 11 &&
  phone.startsWith("09") &&
  Array.from(phone).every((char) => char >= "0" && char <= "9");
