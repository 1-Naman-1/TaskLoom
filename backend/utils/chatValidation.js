export const isValidThreadId = (threadId) =>
  typeof threadId === "string" &&
  threadId.trim().length >= 1 &&
  threadId.length <= 100;

export const validateChatMessage = (message) => {
  if (typeof message !== "string" || !message.trim()) {
    return "Message is required.";
  }

  if (message.length > 10000) {
    return "Message cannot exceed 10000 characters.";
  }

  return null;
};

export const sendInsufficientCredits = (res) =>
  res.status(402).json({
    success: false,
    message: "Insufficient credits. Please purchase more credits to continue.",
  });
