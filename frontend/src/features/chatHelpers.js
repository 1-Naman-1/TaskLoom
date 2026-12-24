const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

export function normalizeAssistantReply(reply) {
  if (typeof reply === "string") return reply;
  if (reply == null) return "";
  try {
    return JSON.stringify(reply, null, 2);
  } catch {
    return String(reply);
  }
}

export async function uploadImageToCloudinary(file) {
  if (!file) return null;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error(
      "Cloudinary config missing. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in frontend .env."
    );
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  formData.append("folder", "taskloom/instagram");

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    { method: "POST", body: formData }
  );
  const data = await response.json();

  if (!response.ok || !data?.secure_url) {
    throw new Error(data?.error?.message || "Cloudinary image upload failed.");
  }

  return {
    secure_url: data.secure_url,
    public_id: data.public_id,
    width: data.width,
    height: data.height,
    format: data.format,
  };
}

export function buildMessageWithImage(userPrompt, image, imageDescription) {
  let message = userPrompt || "Publish this image to my Instagram account.";
  if (image?.secure_url) {
    message += `\n\nImage URL: ${image.secure_url}`;
    message += `\nImage public ID: ${image.public_id || ""}`;
    if (imageDescription.trim()) {
      message += `\nImage description: ${imageDescription.trim()}`;
    }
    message +=
      "\nIf I asked to publish this on Instagram, prepare a caption and request approval before publishing.";
  }
  return message;
}

export function parseApprovalInterrupt(response, fallbackAgentId, fallbackThreadId) {
  const item = response?.interrupts?.[0];
  const approvalData = item?.value ?? item;
  if (!approvalData) return null;

  const common = {
    agentId: fallbackAgentId,
    threadId: response?.threadId ?? fallbackThreadId,
  };

  if (approvalData.type === "email_approval" && approvalData.email) {
    return {
      approval: {
        ...common,
        type: "email",
        email: {
          to: approvalData.email.to ?? "",
          subject: approvalData.email.subject ?? "",
          body: approvalData.email.body ?? "",
        },
      },
      promptMessage:
        "Please review the email details below and approve or reject sending.",
    };
  }

  if (approvalData.type === "calendar_approval" && approvalData.event) {
    return {
      approval: {
        ...common,
        type: "calendar",
        event: {
          summary: approvalData.event.summary ?? "",
          description: approvalData.event.description ?? "",
          startDateTime: approvalData.event.startDateTime ?? "",
          endDateTime: approvalData.event.endDateTime ?? "",
          timeZone: approvalData.event.timeZone ?? "Asia/Kolkata",
        },
      },
      promptMessage:
        "Please review the calendar event details below and approve or reject creating it.",
    };
  }

  if (
    [
      "instagram_publish_approval",
      "instagram_approval",
      "publish_instagram_image_approval",
    ].includes(approvalData.type)
  ) {
    return {
      approval: {
        ...common,
        type: "instagram",
        imageUrl: approvalData.imageUrl ?? approvalData.image_url ?? "",
        caption: approvalData.caption ?? "",
        topic: approvalData.topic ?? "",
        imageDescription: approvalData.imageDescription ?? "",
        hashtags: Array.isArray(approvalData.hashtags)
          ? approvalData.hashtags
          : [],
      },
      promptMessage:
        "Please review the image and caption below before publishing to Instagram.",
    };
  }

  return null;
}
