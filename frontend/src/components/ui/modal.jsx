import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  maxWidth = "max-w-lg",
  className,
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/75 transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0" />
        <DialogPrimitive.Popup
          className={cn(
            "fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-[#27272A] bg-[#141416] text-zinc-100 shadow-2xl transition-all duration-150 outline-none data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0",
            maxWidth,
            className
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-zinc-800/80 px-5 py-4">
            <div className="min-w-0">
              {title && (
                <DialogPrimitive.Title className="text-base font-medium tracking-tight text-zinc-100">
                  {title}
                </DialogPrimitive.Title>
              )}
              {description && (
                <DialogPrimitive.Description className="mt-1 text-xs leading-relaxed text-zinc-400">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Close modal"
              className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-[#1F1F23] hover:text-zinc-100"
            >
              <X size={16} />
            </DialogPrimitive.Close>
          </div>

          {children && (
            <div className="max-h-[70vh] overflow-y-auto px-5 py-4 tl-scrollbar">
              {children}
            </div>
          )}

          {footer && (
            <div className="flex items-center justify-end gap-2 border-t border-zinc-800/80 bg-[#111113] px-5 py-3.5">
              {footer}
            </div>
          )}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function ConfirmModal({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "destructive",
  loading = false,
  onConfirm,
}) {
  return (
    <Modal
      open={open}
      onOpenChange={(nextOpen) => {
        if (!loading) onOpenChange(nextOpen);
      }}
      maxWidth="max-w-md"
      title={title}
      footer={
        <>
          <Button
            type="button"
            variant="ghost"
            disabled={loading}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={variant}
            disabled={loading}
            onClick={onConfirm}
          >
            {loading ? "Processing..." : confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3.5">
        <div
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-lg border",
            variant === "destructive"
              ? "border-red-500/25 bg-red-500/10 text-red-400"
              : "border-[#27272A] bg-[#1F1F23] text-zinc-200"
          )}
        >
          <AlertTriangle size={16} />
        </div>
        <p className="text-sm leading-relaxed text-zinc-300">{description}</p>
      </div>
    </Modal>
  );
}
