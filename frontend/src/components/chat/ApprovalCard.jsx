import {
  CalendarDays,
  Check,
  Clock,
  ExternalLink,
  ImagePlus,
  Mail,
  ShieldAlert,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { surfaceCard } from "@/lib/styles";

const APPROVAL_META = {
  email: {
    title: "Email Approval Required",
    subtitle: "Verify recipient, subject, and message before sending.",
    approveLabel: "Approve & Send",
    badge: "Gmail",
    Icon: Mail,
  },
  calendar: {
    title: "Calendar Event Approval",
    subtitle: "Confirm schedule details before creating on Google Calendar.",
    approveLabel: "Approve & Create",
    badge: "Calendar",
    Icon: CalendarDays,
  },
  instagram: {
    title: "Instagram Publish Approval",
    subtitle: "Review media, caption, and hashtags before publishing.",
    approveLabel: "Approve & Publish",
    badge: "Instagram",
    Icon: ImagePlus,
  },
};

function DetailRow({ label, children }) {
  return (
    <div className="space-y-1">
      <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
        {label}
      </p>
      <div className="text-sm text-zinc-100">{children}</div>
    </div>
  );
}

function ApprovalDetails({ pendingApproval }) {
  if (pendingApproval.type === "email") {
    return (
      <div className="space-y-3.5 rounded-lg border border-[#27272A] bg-[#09090B] p-4">
        <DetailRow label="To">
          <span className="break-all font-mono text-xs font-medium text-zinc-200">
            {pendingApproval.email.to || "Not provided"}
          </span>
        </DetailRow>
        <DetailRow label="Subject">
          <span className="font-medium text-zinc-100">
            {pendingApproval.email.subject || "No subject"}
          </span>
        </DetailRow>
        <DetailRow label="Message">
          <p className="whitespace-pre-wrap break-words leading-relaxed text-zinc-300">
            {pendingApproval.email.body || "No message provided"}
          </p>
        </DetailRow>
      </div>
    );
  }

  if (pendingApproval.type === "calendar") {
    const { event } = pendingApproval;
    const formatEventTime = (value) =>
      value
        ? new Date(value).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: event.timeZone,
          })
        : "Not provided";

    return (
      <div className="space-y-3.5 rounded-lg border border-[#27272A] bg-[#09090B] p-4">
        <DetailRow label="Event Title">
          <span className="font-medium text-zinc-100">
            {event.summary || "Untitled event"}
          </span>
        </DetailRow>
        {event.description && (
          <DetailRow label="Description">
            <p className="whitespace-pre-wrap leading-relaxed text-zinc-300">
              {event.description}
            </p>
          </DetailRow>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <DetailRow label="Starts">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-200">
              <CalendarDays size={13} className="text-zinc-400" />
              {formatEventTime(event.startDateTime)}
            </span>
          </DetailRow>
          <DetailRow label="Ends">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-200">
              <Clock size={13} className="text-zinc-400" />
              {formatEventTime(event.endDateTime)}
            </span>
          </DetailRow>
        </div>
        <p className="font-mono text-[11px] text-zinc-500">
          Timezone: {event.timeZone}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5 rounded-lg border border-[#27272A] bg-[#09090B] p-4">
      {pendingApproval.imageUrl && (
        <div className="overflow-hidden rounded-lg border border-[#27272A] bg-black">
          <img
            src={pendingApproval.imageUrl}
            alt="Instagram post preview"
            className="max-h-72 w-full object-contain"
          />
        </div>
      )}
      <DetailRow label="Caption">
        <p className="whitespace-pre-wrap break-words leading-relaxed text-zinc-200">
          {pendingApproval.caption || "No caption provided"}
        </p>
      </DetailRow>
      {pendingApproval.topic && (
        <DetailRow label="Topic">
          <span className="text-zinc-300">{pendingApproval.topic}</span>
        </DetailRow>
      )}
      {pendingApproval.hashtags.length > 0 && (
        <DetailRow label="Hashtags">
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {pendingApproval.hashtags.map((tag, index) => (
              <Badge key={`${tag}-${index}`} variant="neutral" className="font-mono">
                {tag.startsWith("#") ? tag : `#${tag}`}
              </Badge>
            ))}
          </div>
        </DetailRow>
      )}
      {pendingApproval.imageUrl && (
        <a
          href={pendingApproval.imageUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 underline-offset-4 hover:text-zinc-100 hover:underline"
        >
          Open original image
          <ExternalLink size={12} />
        </a>
      )}
    </div>
  );
}

export function ApprovalCard({ pendingApproval, approvalLoading, onApprove }) {
  const meta = APPROVAL_META[pendingApproval.type] || APPROVAL_META.email;
  const { Icon } = meta;

  return (
    <div className={`${surfaceCard} border-[#3F3F46] p-5`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#27272A] bg-[#1F1F23] text-zinc-200">
            <Icon className="size-4" strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-medium text-zinc-100">{meta.title}</h3>
              <Badge variant="neutral" className="font-mono">
                {meta.badge}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-zinc-400">{meta.subtitle}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-500">
          <ShieldAlert size={13} />
          Awaiting approval
        </span>
      </div>

      <ApprovalDetails pendingApproval={pendingApproval} />

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={approvalLoading}
          onClick={() => onApprove(false)}
        >
          <X className="size-3.5" />
          {approvalLoading ? "Processing..." : "Reject"}
        </Button>
        <Button
          type="button"
          variant="default"
          size="sm"
          disabled={approvalLoading}
          onClick={() => onApprove(true)}
        >
          <Check className="size-3.5" />
          {approvalLoading ? "Processing..." : meta.approveLabel}
        </Button>
      </div>
    </div>
  );
}
