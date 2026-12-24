import { google } from "googleapis";
import jwt from "jsonwebtoken";
import axios from "axios";
import IntegrationConnection from "../models/integration.model.js";
import {
  createGoogleOAuthClient,
  GOOGLE_SCOPES,
} from "../config/googleOAuth.js";
import { encrypt } from "../utils/encrypt.js";

const INSTAGRAM_SCOPES = [
  "instagram_basic",
  "instagram_content_publish",
  "instagram_manage_comments",
  "instagram_manage_messages",
];

const getFrontendUrl = () => {
  const raw =
    process.env.FRONTEND_URL ||
    process.env.CLIENT_URL ||
    "http://localhost:5173";
  return raw.split(",")[0].trim().replace(/\/+$/, "");
};

const getInstagramConfig = () => ({
  appId: process.env.INSTAGRAM_APP_ID,
  configId: process.env.INSTAGRAM_CONFIG_ID,
  redirectUri: process.env.INSTAGRAM_REDIRECT_URI,
  graphVersion: process.env.INSTAGRAM_GRAPH_VERSION || "v23.0",
});

const requireUserId = (req, res, unauthorizedMessage = "Please login first") => {
  const userId = req.user?._id || req.user?.id;
  if (!userId) {
    res.status(401).json({
      success: false,
      message: unauthorizedMessage,
    });
    return null;
  }
  return userId;
};

const signOAuthState = (userId, purpose) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing.");
  }

  return jwt.sign(
    { userId: String(userId), purpose },
    process.env.JWT_SECRET,
    { expiresIn: "10m" }
  );
};

const verifyOAuthState = (state, expectedPurpose) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing.");
  }

  const decoded = jwt.verify(state, process.env.JWT_SECRET);
  if (decoded.purpose !== expectedPurpose || !decoded.userId) {
    return null;
  }

  return decoded;
};

const disconnectProvider = async (
  req,
  res,
  { provider, unauthorizedMessage, notFoundMessage, successMessage, errorMessage, logLabel }
) => {
  try {
    const userId = requireUserId(req, res, unauthorizedMessage);
    if (!userId) return;

    const connection = await IntegrationConnection.findOne({
      userId,
      provider,
    });

    if (!connection) {
      return res.status(404).json({
        success: false,
        message: notFoundMessage,
      });
    }

    await IntegrationConnection.deleteOne({
      _id: connection._id,
      userId,
    });

    return res.status(200).json({
      success: true,
      message: successMessage,
    });
  } catch (error) {
    console.error(logLabel, error.message);

    return res.status(500).json({
      success: false,
      message: errorMessage,
    });
  }
};

// Connect Google account
export const connectGoogle = async (req, res) => {
  try {
    const userId = requireUserId(req, res);
    if (!userId) return;

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Server authentication secret is missing.",
      });
    }

    const oauthClient = createGoogleOAuthClient();
    const state = signOAuthState(userId, "google-oauth");

    const url = oauthClient.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: GOOGLE_SCOPES,
      state,
    });

    return res.status(200).json({
      success: true,
      url,
    });
  } catch (error) {
    console.error("Connect Google:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to connect Google",
    });
  }
};

// Google OAuth callback
export const googleCallback = async (req, res) => {
  const frontendUrl = getFrontendUrl();

  try {
    const { code, state, error } = req.query;

    if (error || typeof code !== "string" || typeof state !== "string") {
      return res.redirect(`${frontendUrl}/integrations?google=error`);
    }

    const decoded = verifyOAuthState(state, "google-oauth");
    if (!decoded) {
      return res.redirect(`${frontendUrl}/integrations?google=error`);
    }

    const oauthClient = createGoogleOAuthClient();
    const { tokens } = await oauthClient.getToken(code);
    oauthClient.setCredentials(tokens);

    const oauth2 = google.oauth2({ version: "v2", auth: oauthClient });
    const { data: profile } = await oauth2.userinfo.get();

    if (!profile.id || !profile.email) {
      return res.redirect(`${frontendUrl}/integrations?google=error`);
    }

    const filter = {
      userId: decoded.userId,
      provider: "google",
      providerAccountId: profile.id,
    };

    let connection = await IntegrationConnection.findOne(filter).select(
      "+tokens.refreshToken +tokens.accessToken"
    );

    if (!connection) {
      connection = new IntegrationConnection({
        ...filter,
        services: [],
        tokens: {},
      });
    }

    connection.services = [
      ...new Set([
        ...(connection.services || []),
        "gmail",
        "google_calendar",
      ]),
    ];

    connection.account = {
      ...connection.account?.toObject?.(),
      email: profile.email,
      displayName: profile.name || "",
    };

    connection.scopes = tokens.scope ? tokens.scope.split(" ") : GOOGLE_SCOPES;

    if (tokens.refresh_token) {
      connection.tokens.refreshToken = encrypt(tokens.refresh_token);
    }

    if (tokens.access_token) {
      connection.tokens.accessToken = encrypt(tokens.access_token);
    }

    if (tokens.expiry_date) {
      connection.tokens.expiresAt = new Date(tokens.expiry_date);
    }

    connection.status = "connected";
    connection.connectedAt = new Date();

    await connection.save();

    return res.redirect(`${frontendUrl}/integrations?google=connected`);
  } catch (error) {
    console.error("Google OAuth callback:", error.message);

    return res.redirect(`${frontendUrl}/integrations?google=error`);
  }
};

// Get connected integrations
export const getIntegrations = async (req, res) => {
  try {
    const userId = requireUserId(req, res);
    if (!userId) return;

    const integrations = await IntegrationConnection.find({
      userId,
      status: "connected",
    }).select("-tokens");

    const googleConnection = integrations.find(
      (item) => item.provider === "google"
    );

    const instagramConnection = integrations.find(
      (item) => item.provider === "instagram"
    );

    res.status(200).json({
      success: true,
      integrations: {
        gmail: {
          connected: googleConnection?.services.includes("gmail") || false,
          email: googleConnection?.account?.email || null,
        },
        googleCalendar: {
          connected:
            googleConnection?.services.includes("google_calendar") || false,
          email: googleConnection?.account?.email || null,
        },
        instagram: {
          connected:
            instagramConnection?.services.includes("instagram") || false,
          username: instagramConnection?.account?.username || null,
        },
      },
    });
  } catch (error) {
    console.error("Get integrations:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch integrations",
    });
  }
};

// Start Instagram OAuth
export const connectInstagram = async (req, res) => {
  try {
    const userId = requireUserId(req, res);
    if (!userId) return;

    const { appId, configId, redirectUri } = getInstagramConfig();

    if (!appId || !configId || !redirectUri || !process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Instagram OAuth environment variables are missing",
      });
    }

    const state = signOAuthState(userId, "instagram-oauth");

    const params = new URLSearchParams({
      client_id: appId,
      config_id: configId,
      display: "popup",
      override_default_response_type: "true",
      redirect_uri: redirectUri,
      response_type: "code",
      state,
      prompt: "login",
    });

    const url = `https://www.facebook.com/dialog/oauth?${params.toString()}`;

    return res.status(200).json({
      success: true,
      url,
    });
  } catch (error) {
    console.error("Connect Instagram:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to connect Instagram",
    });
  }
};

// Instagram OAuth callback
export const instagramCallback = async (req, res) => {
  const frontendUrl = getFrontendUrl();

  try {
    const { code, state, error, error_description } = req.query;

    if (error) {
      console.error(
        "Instagram authorization error:",
        error_description || error
      );

      return res.redirect(`${frontendUrl}/integrations?instagram=error`);
    }

    if (typeof code !== "string" || typeof state !== "string") {
      return res.redirect(`${frontendUrl}/integrations?instagram=error`);
    }

    const decoded = verifyOAuthState(state, "instagram-oauth");
    if (!decoded) {
      return res.redirect(`${frontendUrl}/integrations?instagram=error`);
    }

    const { graphVersion } = getInstagramConfig();
    const accountId = process.env.INSTAGRAM_ACCOUNT_ID;
    const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;

    if (!accountId || !accessToken) {
      throw new Error("Instagram account credentials are missing.");
    }

    const profileResponse = await axios.get(
      `https://graph.facebook.com/${graphVersion}/${accountId}`,
      {
        params: {
          fields: "id,username",
          access_token: accessToken,
        },
        timeout: 15000,
      }
    );

    const profile = profileResponse.data;

    if (!profile?.id) {
      throw new Error("Unable to fetch Instagram profile.");
    }

    const filter = {
      userId: decoded.userId,
      provider: "instagram",
      providerAccountId: String(profile.id),
    };

    let connection = await IntegrationConnection.findOne(filter).select(
      "+tokens.accessToken"
    );

    if (!connection) {
      connection = new IntegrationConnection({
        ...filter,
        services: [],
        tokens: {},
      });
    }

    connection.services = [
      ...new Set([...(connection.services || []), "instagram"]),
    ];

    connection.account = {
      ...connection.account?.toObject?.(),
      username: profile.username,
      displayName: profile.username,
    };

    connection.tokens.accessToken = encrypt(accessToken);
    connection.tokens.expiresAt = null;
    connection.scopes = INSTAGRAM_SCOPES;
    connection.status = "connected";
    connection.connectedAt = new Date();

    await connection.save();
    return res.redirect(`${frontendUrl}/integrations?instagram=connected`);
  } catch (error) {
    console.error(
      "Instagram OAuth callback:",
      error.response?.data || error.message
    );

    return res.redirect(`${frontendUrl}/integrations?instagram=error`);
  }
};

// Get Instagram connection status
export const getInstagramStatus = async (req, res) => {
  try {
    const userId = requireUserId(req, res);
    if (!userId) return;

    const connection = await IntegrationConnection.findOne({
      userId,
      provider: "instagram",
      services: "instagram",
      status: "connected",
    }).select("-tokens");

    return res.status(200).json({
      success: true,
      instagram: {
        connected: Boolean(connection),
        username: connection?.account?.username || null,
        connectedAt: connection?.connectedAt || null,
      },
    });
  } catch (error) {
    console.error("Get Instagram status:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch Instagram status",
    });
  }
};

// Disconnect Instagram
export const disconnectInstagram = (req, res) =>
  disconnectProvider(req, res, {
    provider: "instagram",
    notFoundMessage: "Instagram account is not connected",
    successMessage: "Instagram disconnected successfully",
    errorMessage: "Unable to disconnect Instagram",
    logLabel: "Disconnect Instagram:",
  });

export const disconnectGoogle = (req, res) =>
  disconnectProvider(req, res, {
    provider: "google",
    unauthorizedMessage: "Unauthorized",
    notFoundMessage: "Google account is not connected",
    successMessage: "Google account disconnected successfully",
    errorMessage: "Failed to disconnect Google account",
    logLabel: "Disconnect Google Error:",
  });
