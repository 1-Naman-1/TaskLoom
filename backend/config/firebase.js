import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cert, initializeApp } from "firebase-admin";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const RENDER_SECRET_PATH = "/etc/secrets/serviceAccountKey.json";
const LOCAL_KEY_PATHS = [
  path.resolve(__dirname, "../serviceAccountKey.json"),
  path.resolve(process.cwd(), "serviceAccountKey.json"),
];

const parseServiceAccountJson = (raw, sourceLabel) => {
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed.private_key === "string") {
      parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
    }
    return parsed;
  } catch (error) {
    throw new Error(
      `Invalid Firebase service account JSON in ${sourceLabel}: ${error.message}`
    );
  }
};

const loadServiceAccount = () => {
  // 1. Environment variable (JSON string)
  const envKey = process.env.SERVICE_ACCOUNT_KEY?.trim();
  if (envKey) {
    return parseServiceAccountJson(envKey, "process.env.SERVICE_ACCOUNT_KEY");
  }

  // 2. Render Secret File path
  if (fs.existsSync(RENDER_SECRET_PATH)) {
    const raw = fs.readFileSync(RENDER_SECRET_PATH, "utf8");
    return parseServiceAccountJson(raw, RENDER_SECRET_PATH);
  }

  // 3. Local ./serviceAccountKey.json fallback for local development
  for (const localPath of LOCAL_KEY_PATHS) {
    if (fs.existsSync(localPath)) {
      const raw = fs.readFileSync(localPath, "utf8");
      return parseServiceAccountJson(raw, localPath);
    }
  }

  throw new Error(
    "Firebase service account key not found. Set process.env.SERVICE_ACCOUNT_KEY (JSON), mount /etc/secrets/serviceAccountKey.json, or place ./serviceAccountKey.json in backend/."
  );
};

const serviceAccount = loadServiceAccount();

export const app = initializeApp({
  credential: cert(serviceAccount),
});
