const sendOtp = async (phoneNumber) => {
   if (!process.env.SEMAPHORE_API_KEY || process.env.SEMAPHORE_API_KEY.trim() === "") {
    const devCode = Math.floor(100000 + Math.random() * 900000).toString();
    console.log("========================================");
    console.log("OTP (dev mode — no SMS sent)");
    console.log(`Phone  : ${phoneNumber}`);
    console.log(`Code   : ${devCode}`);
    console.log("========================================");
    return devCode;
  }

  const response = await fetch("https://api.semaphore.co/api/v4/otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apikey: process.env.SEMAPHORE_API_KEY,
      number: phoneNumber,
      message:
        "Your EcoAid verification code is: {otp}. Valid for 10 minutes. Do not share this with anyone.",
      sendername: process.env.SEMAPHORE_SENDER_NAME,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    console.log(error)
    throw new Error(error?.message ?? "Failed to send OTP");
  }

  const result = await response.json();
  const code = result[0]?.code?.toString();



  if (!code) {
    throw new Error("We couldn't send your verification code. Please try again in a moment.");
  }

  return code;
};

// never throws: what Semaphore does not accept is counted as failed
const sendSms = async (numbers, message) => {
  const apikey = process.env.SEMAPHORE_API_KEY?.trim();

  if (process.env.SMS_DRY_RUN === "true" || !apikey) {
    console.log(`SMS (dry run, not sent) to ${numbers.join(",")}: ${message}`);
    return { sent: numbers.length, failed: 0 };
  }

  try {
    const response = await fetch("https://api.semaphore.co/api/v4/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apikey,
        number: numbers.join(","),
        message,
        sendername: process.env.SEMAPHORE_SENDER_NAME,
      }),
    });
    const result = await response.json();

    if (!response.ok || !Array.isArray(result)) {
      console.log("SMS send failed:", result);
      return { sent: 0, failed: numbers.length };
    }

    const sent = result.filter((entry) => entry.status !== "Failed").length;
    return { sent, failed: numbers.length - sent };
  } catch (error) {
    console.log("SMS send failed:", error.message);
    return { sent: 0, failed: numbers.length };
  }
};

export { sendOtp, sendSms };
