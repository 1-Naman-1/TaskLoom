import mongoose from "mongoose";
import { google } from "googleapis";
import jwt from "jsonwebtoken";

import IntegrationConnection from "../models/integration.model.js";
import { decrypt } from "../utils/encrypt.js";

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) return;

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
}

export function verifyBackendToken(token) {
  if (!process.env.TASKLOOM_MCP_SECRET) {
    throw new Error("MCP authentication is not configured.");
  }

  if (!token) {
    throw new Error("Missing backend authentication token.");
  }

  const payload = jwt.verify(token, process.env.TASKLOOM_MCP_SECRET, {
    algorithms: ["HS256"],
    issuer: "taskloom-backend",
    audience: "taskloom-mcp",
  });

  if (
    typeof payload !== "object" ||
    typeof payload.sub !== "string" ||
    !payload.sub
  ) {
    throw new Error("Invalid backend identity.");
  }

  return payload.sub;
}

export async function getGoogleOAuthClient(userId, requiredService) {
  await connectDatabase();

  if (
    !process.env.GOOGLE_CLIENT_ID ||
    !process.env.GOOGLE_CLIENT_SECRET ||
    !process.env.GOOGLE_REDIRECT_URI
  ) {
    throw new Error("Google OAuth environment variables are missing.");
  }

  const integration = await IntegrationConnection.findOne({
    userId,
    provider: "google",
    status: "connected",
    services: requiredService,
  }).select("+tokens.refreshToken");

  if (!integration?.tokens?.refreshToken) {
    throw new Error(
      `Google ${requiredService} is not connected or its refresh token is unavailable.`
    );
  }

  const refreshToken = decrypt(integration.tokens.refreshToken);

  const oauthClient = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

  oauthClient.setCredentials({
    refresh_token: refreshToken,
  });

  return oauthClient;
}

export async function getGmailClient(userId) {
  const oauthClient = await getGoogleOAuthClient(userId, "gmail");
  return google.gmail({ version: "v1", auth: oauthClient });
}

export async function getCalendarClient(userId) {
  const oauthClient = await getGoogleOAuthClient(userId, "google_calendar");
  return google.calendar({ version: "v3", auth: oauthClient });
}

export function errorResponse(message) {
  return {
    isError: true,
    content: [{ type: "text", text: message }],
  };
}

export function textResponse(payload) {
  return {
    content: [{ type: "text", text: JSON.stringify(payload) }],
  };
}

function decodeBase64Url(data = "") {
  if (!data) return "";
  return Buffer.from(data, "base64url").toString("utf8");
}

export function getHeader(headers = [], name) {
  const header = headers.find(
    (item) => item.name?.toLowerCase() === name.toLowerCase()
  );
  return header?.value || "";
}

export function extractMessageBody(payload) {
  if (!payload) return "";

  if (payload.mimeType === "text/plain" && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }

  if (payload.parts?.length) {
    const plainPart = payload.parts.find(
      (part) => part.mimeType === "text/plain" && part.body?.data
    );

    if (plainPart) {
      return decodeBase64Url(plainPart.body.data);
    }

    for (const part of payload.parts) {
      const body = extractMessageBody(part);
      if (body) return body;
    }
  }

  if (payload.body?.data) {
    const body = decodeBase64Url(payload.body.data);

    if (payload.mimeType === "text/html") {
      return body
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .trim();
    }

    return body;
  }

  return "";
}

export function isPrivateOrLocalHostname(hostname) {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return (
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized.endsWith(".local") ||
    normalized === "0.0.0.0" ||
    normalized === "::1" ||
    /^127\./.test(normalized) ||
    /^10\./.test(normalized) ||
    /^192\.168\./.test(normalized) ||
    /^169\.254\./.test(normalized) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(normalized) ||
    /^(fc|fd|fe80:)/i.test(normalized)
  );
}

export function formatHashtags(hashtags = []) {
  return hashtags
    .map((tag) => `#${String(tag).replace(/^#+/, "")}`)
    .join(" ");
}
