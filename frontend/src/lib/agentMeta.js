import { CalendarDays, Eye, Globe, Mail, Send } from "lucide-react";
import { FaInstagram } from "react-icons/fa";

export const AGENT_MODELS = [
  {
    id: "openai/gpt-oss-120b",
    label: "GPT-OSS 120B",
    badge: "Flagship",
    description: "Best for complex reasoning, multi-step tools, and nuanced instructions.",
  },
  {
    id: "openai/gpt-oss-20b",
    label: "GPT-OSS 20B",
    badge: "Fast",
    description: "Low-latency responses ideal for quick lookups and routine workflows.",
  },
];

export const AGENT_TOOLS = [
  {
    id: "web.search",
    name: "Web Search",
    shortLabel: "Web",
    description: "Search the live web for up-to-date answers and sources.",
    icon: Globe,
    tone: "text-zinc-200 bg-[#1F1F23] border-zinc-700/70",
  },
  {
    id: "gmail.read",
    name: "Read Emails",
    shortLabel: "Read Gmail",
    description: "Inspect and summarize messages from your connected inbox.",
    icon: Mail,
    tone: "text-zinc-200 bg-[#1F1F23] border-zinc-700/70",
  },
  {
    id: "gmail.send",
    name: "Send Emails",
    shortLabel: "Send Gmail",
    description: "Draft and send emails with human-in-the-loop approval.",
    icon: Send,
    tone: "text-zinc-200 bg-[#1F1F23] border-zinc-700/70",
  },
  {
    id: "event.schedule",
    name: "Schedule Events",
    shortLabel: "Calendar",
    description: "Create and review Google Calendar events before confirming.",
    icon: CalendarDays,
    tone: "text-zinc-200 bg-[#1F1F23] border-zinc-700/70",
  },
  {
    id: "image.analyze",
    name: "Analyze Image",
    shortLabel: "Vision",
    description: "Extract context and insights from uploaded images.",
    icon: Eye,
    tone: "text-zinc-200 bg-[#1F1F23] border-zinc-700/70",
  },
  {
    id: "post.instagram",
    name: "Post on Instagram",
    shortLabel: "Instagram",
    description: "Prepare captions, hashtags, and publish after your approval.",
    icon: FaInstagram,
    tone: "text-zinc-200 bg-[#1F1F23] border-zinc-700/70",
  },
];

export const TOOL_MAP = Object.fromEntries(
  AGENT_TOOLS.map((tool) => [tool.id, tool])
);

export const MODEL_MAP = Object.fromEntries(
  AGENT_MODELS.map((model) => [model.id, model])
);

export function getModelLabel(modelId) {
  return MODEL_MAP[modelId]?.label || modelId || "GPT-OSS 120B";
}

export function formatAgentName(name) {
  if (!name || typeof name !== "string") return "General AI";
  const trimmed = name.trim();
  if (!trimmed) return "General AI";
  // Preserve intentional casing if already capitalized, otherwise title-case words
  if (trimmed === trimmed.toLowerCase()) {
    return trimmed.replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}
