# TaskLoom

TaskLoom is a full-stack AI agent workspace that combines multi-turn chat, customizable tool-enabled agents, and a standalone Model Context Protocol (MCP) server over stdio. It executes read-only lookups automatically via LangGraph while pausing sensitive external actions—sending emails, creating calendar events, and publishing to Instagram—for explicit human-in-the-loop approval.

**Live Demo:** [https://taskloom-1.onrender.com](https://taskloom-1.onrender.com)  
<sub>Note: Hosted on Render's free tier; the initial request after inactivity may take a few seconds due to cold start.</sub>

---

## Key Features

- **General Chat & Custom Agents:** Run standard multi-turn conversations or create custom agents with tailored instructions, selectable Groq models (`openai/gpt-oss-120b`, `openai/gpt-oss-20b`), temperature settings, and per-agent tool permissions.
- **Persistent Conversation Memory:** Stateful LangGraph workflows backed by MongoDB (`MongoDBSaver`), scoped per user (and per agent for agent chats) with a bounded 30-message history window.
- **MCP Tool Runtime (`stdio`):** Dedicated MCP server (`backend/mcp/server.js`) exposing 9 tools for time resolution, Gmail, Google Calendar, Instagram publishing, Gemini Vision image analysis, and Tavily web search.
- **Human-in-the-Loop Approvals:** Sensitive actions (`send_email`, `create_calendar_event`, `publish_instagram_image`) trigger LangGraph `interrupt()` pauses and render an in-app approval card before execution.
- **Short-Lived MCP Authentication:** Backend wraps protected MCP tools in LangChain `DynamicStructuredTool`s that inject a 2-minute HS256 JWT (`TASKLOOM_MCP_SECRET`), keeping raw OAuth credentials and user identity out of the LLM context.
- **Encrypted OAuth & Integrations:** Connect and disconnect Google (Gmail & Google Calendar) and Instagram accounts via OAuth flows with AES-256-GCM encrypted token storage at rest.
- **Image Uploads & Vision Analysis:** Client-side image uploads to Cloudinary (up to 10 MB) support both Gemini Vision analysis and approval-gated Instagram publishing with AI-generated captions. Intent guarding blocks unintended Instagram publish calls when the user only uploads or analyzes an image.
- **Firebase Auth & Session Security:** Google Sign-In via Firebase Authentication verified server-side by `firebase-admin`, exchanging the ID token for a 7-day `HttpOnly` JWT cookie.
- **Credit System & Razorpay Checkout:** New accounts start with 1,000 credits. Atomic MongoDB credit deductions govern usage (`5` per general chat, `10` per agent turn, `15` per approved action), with one-time Razorpay credit pack purchases (`Pro` and `Team`) verified via timing-safe HMAC-SHA256 signatures and captured-payment checks.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router 7, Redux Toolkit, Tailwind CSS 4, Base UI (`@base-ui/react`), Lucide Icons, React Icons, Sonner, Axios |
| **Backend** | Node.js (ESM), Express 5, Mongoose 9, `mongodb` driver, `jsonwebtoken`, `cookie-parser`, `cors`, Zod v4, Axios |
| **Database & State** | MongoDB (application models + LangGraph `MongoDBSaver` checkpoints) |
| **AI & Agent / MCP** | LangGraph (`@langchain/langgraph`), `@langchain/core`, `@langchain/groq` (`openai/gpt-oss-120b`, `openai/gpt-oss-20b`), `@langchain/mcp-adapters`, `@modelcontextprotocol/sdk` & `@modelcontextprotocol/server`, `@google/genai` (Gemini Vision `gemini-2.5-flash`), Tavily Search API |
| **Auth, Integrations & Payments** | Firebase Auth (`firebase` + `firebase-admin`), Google APIs (`googleapis` for Gmail & Calendar), Meta/Instagram Graph API (`v23.0` default), Cloudinary (image hosting), Razorpay (payments), Node `crypto` (AES-256-GCM) |
| **Deployment** | Render (live demo host; backend supports `/etc/secrets/serviceAccountKey.json` or `SERVICE_ACCOUNT_KEY` env var) |

---

## System Architecture & Workflow

TaskLoom separates user-facing API handling, LangGraph agent orchestration, and external tool execution. When a user sends a prompt, the Express API verifies the `HttpOnly` session cookie, checks credits, and invokes a LangGraph workflow backed by MongoDB checkpoints.

For custom agents, `agentGraph.service.js` loads MCP tools from `backend/mcp/server.js` over `stdio`, wraps them with per-request JWT injection (`agentTools.js`), and routes tool calls based on risk:
- **Read-only tools** execute immediately and loop back into the LLM for a grounded response.
- **Write/external action tools** pause execution via LangGraph `interrupt()` and return `202 Accepted` with approval metadata. Once the user approves or rejects in the UI, `POST /api/agent-chat/approve-email` resumes the graph via `Command({ resume: { approved } })`.

```mermaid
flowchart TD
    UI["React Frontend (Vite)"] -->|"Axios + HttpOnly Cookie"| API["Express 5 API (backend/index.js)"]
    API -->|"Firebase ID Token / JWT"| Auth["Auth Middleware & Credit Check"]
    Auth -->|"General Chat"| ChatGraph["LangGraph chatGraph (Groq)"]
    Auth -->|"Custom Agent"| AgentGraph["LangGraph agentGraph (Groq)"]

    ChatGraph <-->|"Checkpoints"| Mongo[("MongoDB")]
    AgentGraph <-->|"Checkpoints"| Mongo

    AgentGraph -->|"Tool Call Decision"| Router{"Action Type?"}
    Router -->|"Approval Required"| Interrupt["LangGraph interrupt() -> 202 Approval Card"]
    Interrupt -->|"User Approve / Reject"| Resume["POST /api/agent-chat/approve-email"]
    Resume -->|"Command(resume)"| AgentGraph

    Router -->|"Read-only / Approved"| Wrapper["agentTools.js (Injects 2m MCP JWT)"]
    Wrapper -->|"stdio (MCPAdapter)"| MCP["TaskLoom MCP Server (mcp/server.js)"]
    MCP -->|"Decrypt AES-256-GCM Tokens"| Mongo
    MCP --> External["Gmail | Google Calendar | Instagram | Gemini Vision | Tavily"]
    External --> MCP --> AgentGraph --> UI
```

---

## Project Structure

```text
taskloom/
├── backend/
│   ├── config/              # MongoDB, Firebase Admin, Google OAuth, Razorpay, and LangGraph checkpointer setup
│   ├── controllers/         # Request handlers for auth, agents, chat, agent chat, integrations, and payments
│   ├── mcp/                 # Standalone stdio MCP server (9 tools), helpers, and LangGraph MCPAdapter client
│   ├── middleware/          # JWT cookie authentication guard (protect.js)
│   ├── models/              # Mongoose schemas: User, Agent, IntegrationConnection, Payment
│   ├── routes/              # Express 5 route modules mounted under /api/*
│   ├── services/            # LangGraph workflows (chatGraph, agentGraph) and JWT-wrapped tool builder (agentTools)
│   ├── utils/               # AES-256-GCM encryption, atomic credit deduction, and chat validation helpers
│   ├── index.js             # Express server entry point, CORS configuration, and route mounting
│   ├── .env.example         # Backend environment variable template
│   └── package.json         # Backend dependencies and start/dev scripts
├── frontend/
│   ├── public/              # Static assets (favicon.svg)
│   ├── src/
│   │   ├── components/      # AppShell, BrandMark, ErrorBoundary, chat/agent/integration/pricing/ui components
│   │   ├── features/        # API wrappers (auth, chat, agents), Cloudinary/approval helpers, pricing plans
│   │   ├── hooks/           # Session bootstrap hook (useFetchMe)
│   │   ├── lib/             # Model/tool metadata (agentMeta.js) and shared style utilities
│   │   ├── pages/           # Login, Home (chat workspace), Agents, CreateAgent, Integration, Pricing
│   │   ├── redux/           # Redux Toolkit store and auth/credits slice
│   │   ├── api.js           # Axios client configured with credentials and 401 session clearing
│   │   ├── firebase.js      # Firebase client initialization for Google Sign-In
│   │   ├── App.jsx          # React Router routes, auth guards, and toaster setup
│   │   └── main.jsx         # React root render with ErrorBoundary and Redux Provider
│   ├── .env.example         # Frontend environment variable template
│   ├── vite.config.js       # Vite build config, Tailwind plugin, and @ alias
│   └── package.json         # Frontend dependencies and dev/build/lint scripts
└── .gitignore               # Ignores env files, service account keys, node_modules, and build artifacts
```

---

## Getting Started (Local Setup)

### Prerequisites

- **Node.js** `>= 20.19.0` (or `>= 22.12.0` to satisfy Vite 8, Mongoose 9, and Express 5 engine requirements)
- **npm**
- **MongoDB** instance (local or MongoDB Atlas)
- Required service accounts/keys depending on enabled features:
  - **Firebase** project with Google Sign-In enabled + Admin service account key
  - **Groq** API key (required for chat, agents, and Instagram caption generation)
  - **Google Cloud** OAuth 2.0 credentials (for Gmail & Google Calendar)
  - **Google AI** API key (for Gemini Vision `analyze_image`)
  - **Tavily** API key (for `web_search`)
  - **Meta / Instagram** app configuration (for Instagram publishing)
  - **Cloudinary** cloud name and unsigned upload preset (for chat image uploads)
  - **Razorpay** key ID and secret (required on startup by `backend/config/razorpay.js`)

### 1. Clone and Install Dependencies

```bash
git clone <your-repo-url>
cd taskloom

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment Variables

Copy the example templates and populate them with your own credentials:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

For Firebase Admin on the backend, provide credentials via **one** of:
1. `SERVICE_ACCOUNT_KEY` environment variable (JSON string)
2. `/etc/secrets/serviceAccountKey.json` (used on Render)
3. `backend/serviceAccountKey.json` (local development fallback; gitignored)

Generate a valid 64-hex-character `ENCRYPTION_KEY`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Run Locally

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend API (default: http://localhost:5000)
cd backend
npm run dev      # uses nodemon index.js (use `npm start` for production)
```

```bash
# Terminal 2 — Frontend App (default: http://localhost:5173)
cd frontend
npm run dev      # Vite dev server
```

Additional frontend scripts (`frontend/package.json`):
- `npm run build` — Production build via Vite
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run ESLint across the frontend

### Environment Variables

| Variable | Location | Purpose |
| --- | --- | --- |
| `PORT` | Backend | Express server port (default: `5000`) |
| `NODE_ENV` | Backend | Environment mode (`development` / `production`); toggles `Secure` & `SameSite=None` cookies |
| `FRONTEND_URL` | Backend | Allowed CORS origin(s) (comma-separated) and OAuth redirect base URL |
| `CLIENT_URL` | Backend | Optional fallback for allowed CORS origin(s) and OAuth redirect base URL |
| `MONGODB_URI` | Backend | MongoDB URI for Mongoose, LangGraph checkpointer, and MCP server |
| `JWT_SECRET` | Backend | Secret signing 7-day session cookies and 10-minute OAuth `state` tokens |
| `ENCRYPTION_KEY` | Backend | 64-character hex key (32 bytes) for AES-256-GCM encryption of OAuth tokens |
| `TASKLOOM_MCP_SECRET` | Backend | Secret signing 2-minute HS256 JWTs between backend and MCP server |
| `SERVICE_ACCOUNT_KEY` | Backend | Firebase Admin service account JSON string (optional if using key file fallback) |
| `GROQ_API_KEY` | Backend | Groq API key for LLM chat, agents, and Instagram caption generation |
| `GROQ_MODEL` | Backend | Optional default Groq model for MCP caption generation (default: `openai/gpt-oss-120b`) |
| `GOOGLE_API_KEY` | Backend | Google Gemini API key for the `analyze_image` MCP tool |
| `GEMINI_VISION_MODEL` | Backend | Optional Gemini vision model (default: `gemini-2.5-flash`) |
| `TAVILY_API_KEY` | Backend | Tavily API key for the `web_search` MCP tool |
| `GOOGLE_CLIENT_ID` | Backend | Google OAuth 2.0 client ID for Gmail & Google Calendar |
| `GOOGLE_CLIENT_SECRET` | Backend | Google OAuth 2.0 client secret |
| `GOOGLE_REDIRECT_URI` | Backend | Google OAuth callback URL (`.../api/integrations/google/callback`) |
| `INSTAGRAM_APP_ID` | Backend | Meta/Facebook App ID for Instagram login dialog |
| `INSTAGRAM_CONFIG_ID` | Backend | Meta Login for Business configuration ID |
| `INSTAGRAM_REDIRECT_URI` | Backend | Instagram OAuth callback URL (`.../api/integrations/instagram/callback`) |
| `INSTAGRAM_GRAPH_VERSION` | Backend | Optional Meta Graph API version (default: `v23.0`) |
| `INSTAGRAM_ACCOUNT_ID` | Backend | Instagram account ID queried during callback profile lookup |
| `INSTAGRAM_ACCESS_TOKEN` | Backend | Instagram Graph API access token encrypted and stored for publishing |
| `RAZORPAY_KEY_ID` | Backend | Razorpay API key ID (also sent to frontend Checkout modal) |
| `RAZORPAY_KEY_SECRET` | Backend | Razorpay API secret for order creation and HMAC-SHA256 verification |
| `VITE_API_URL` | Frontend | Backend API base URL (`VITE_SERVER_URL` also supported as fallback) |
| `VITE_FIREBASE_API_KEY` | Frontend | Firebase Web API key for Google Sign-In popup auth |
| `VITE_CLOUDINARY_CLOUD_NAME` | Frontend | Cloudinary cloud name for direct image uploads |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Frontend | Unsigned Cloudinary upload preset (`taskloom/instagram` folder) |

> **Security Note:** Never commit `.env` files or `serviceAccountKey.json`. Both are excluded in `.gitignore`.

---

## API Endpoints & Integrations Overview

All routes except `/api/health`, `/api/auth/login`, `/api/auth/logout`, and the OAuth callback routes require a valid `token` `HttpOnly` cookie (`protect` middleware).

### Backend Routes

| Group | Method & Path | Auth | Description |
| --- | --- | --- | --- |
| **Health** | `GET /api/health` | Public | Server liveness check (`{ success: true, status: "ok" }`) |
| **Auth** | `POST /api/auth/login` | Public | Verifies Firebase ID token, upserts user, sets 7d JWT cookie |
| **Auth** | `POST /api/auth/logout` | Public | Clears authentication cookie |
| **Auth** | `GET /api/auth/me` | Protected | Returns authenticated user profile and credit balance |
| **Agents** | `POST /api/agents` | Protected | Create a custom agent (`name`, `instructions`, `model`, `temperature`, `tools`) |
| **Agents** | `GET /api/agents` | Protected | List all agents owned by the current user |
| **Agents** | `GET /api/agents/:id` | Protected | Fetch a single user-owned agent |
| **Agents** | `PUT /api/agents/:id` | Protected | Update agent settings, tools, or `isActive` status |
| **Agents** | `DELETE /api/agents/:id` | Protected | Delete a user-owned agent |
| **Chat** | `POST /api/chat` | Protected | General AI chat via LangGraph (`5` credits/message) |
| **Agent Chat** | `POST /api/agent-chat` | Protected | Run custom agent graph; returns `200` reply (`10` credits) or `202` approval interrupt |
| **Agent Chat** | `POST /api/agent-chat/approve-email` | Protected | Resume paused email, calendar, or Instagram approval (`15` credits if approved) |
| **Integrations** | `GET /api/integrations` | Protected | Fetch connection status for Gmail, Google Calendar, and Instagram |
| **Integrations** | `GET /api/integrations/google/connect` | Protected | Generate Google OAuth consent URL with signed `state` |
| **Integrations** | `GET /api/integrations/google/callback` | Public (`state`) | Exchange code for tokens, encrypt & store, redirect to frontend |
| **Integrations** | `POST /api/integrations/google/disconnect` | Protected | Remove stored Google connection (Gmail & Calendar) |
| **Integrations** | `GET /api/integrations/instagram/auth` | Protected | Generate Meta OAuth dialog URL with signed `state` |
| **Integrations** | `GET /api/integrations/instagram/callback` | Public (`state`) | Verify state, fetch Instagram profile, encrypt & store access token |
| **Integrations** | `GET /api/integrations/instagram/status` | Protected | Return Instagram connection status and username |
| **Integrations** | `POST /api/integrations/instagram/disconnect` | Protected | Remove stored Instagram connection |
| **Payments** | `POST /api/payment/create` | Protected | Create Razorpay order (`pro`: ₹299 / 500 credits, `team`: ₹799 / 2,000 credits) |
| **Payments** | `POST /api/payment/verify` | Protected | Verify HMAC-SHA256 signature & captured status, then credit user |

### MCP Tools (`backend/mcp/server.js`)

| MCP Tool | Agent Tool ID | Approval Required | Description |
| --- | --- | --- | --- |
| `get_current_time` | Always enabled | No | Returns current UTC ISO timestamp for relative date resolution |
| `list_emails` | `gmail.read` | No | Lists or searches Gmail messages using Gmail query syntax |
| `read_email` | `gmail.read` | No | Fetches and extracts full content of a Gmail message by ID |
| `send_email` | `gmail.send` | **Yes** | Sends an email through the user's connected Gmail account |
| `list_calendar_events` | `event.schedule` | No | Lists events from the user's primary Google Calendar |
| `create_calendar_event` | `event.schedule` | **Yes** | Creates an event on the user's primary Google Calendar (`Asia/Kolkata` default) |
| `publish_instagram_image` | `post.instagram` | **Yes** | Publishes a public HTTPS image (with caption/hashtags) via Meta Graph API |
| `analyze_image` | `image.analyze` | No | Downloads a validated public HTTPS image (<=10 MB, SSRF-guarded) and analyzes it with Gemini Vision |
| `web_search` | `web.search` | No | Runs a live web search via Tavily API |

### OAuth Implementation Notes

- **Google OAuth:** Requests offline access with `prompt: "consent"` and scopes for `openid`, `email`, `profile`, `gmail.send`, `gmail.readonly`, `calendar.events`, and `calendar.readonly`. Refresh and access tokens are encrypted with AES-256-GCM before saving to MongoDB.
- **Instagram Integration:** Uses a Meta OAuth login dialog (`https://www.facebook.com/dialog/oauth`) with a JWT-signed `state` parameter. Upon callback verification, the backend retrieves the profile using the configured `INSTAGRAM_ACCOUNT_ID` and `INSTAGRAM_ACCESS_TOKEN` environment variables and saves the encrypted token to the user's `IntegrationConnection` record.
