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

// Drops spaces and dashes only; the 09XXXXXXXXX check stays where it is.
export const cleanPhone = (phone) =>
  Array.from(String(phone ?? ""))
    .filter((char) => char.trim() !== "" && char !== "-")
    .join("");
