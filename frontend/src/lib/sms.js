// who may text residents; keep in step with the /sms route and ROLE_MATRIX
export const SMS_ROLES = ["CAPTAIN", "SECRETARY", "SK"];

export const lastSentText = (broadcast) => {
  const date = new Date(broadcast.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  const noun = broadcast.recipientCount === 1 ? "resident" : "residents";

  return `Texted ${date} · ${broadcast.recipientCount} ${noun}`;
};
