// "First Middle Last"; a missing middle name is skipped, and so is "NA" (saved when there is none)
export const formatFullName = (user) =>
  [user?.firstName, user?.middleName, user?.lastName]
    .filter((part) => part && part !== "NA")
    .join(" ");
