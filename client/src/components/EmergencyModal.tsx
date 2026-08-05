import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Phone, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { KENYA_EMERGENCY_CONTACTS } from "./AppLayout";

interface EmergencyModalProps {
  open: boolean;
  onClose: () => void;
}

export default function EmergencyModal({ open, onClose }: EmergencyModalProps) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto p-0">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-destructive/5 border-b border-destructive/20 px-6 py-4 flex items-start justify-between gap-4">
          <div>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2.5 text-destructive">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-destructive/10">
                  <AlertTriangle className="h-4 w-4 animate-pulse" />
                </div>
                Emergency Contacts — Kenya
              </DialogTitle>
            </DialogHeader>
            <p className="text-xs text-muted-foreground mt-1.5">
              If you or someone else is in immediate danger, call <strong>999</strong> or <strong>112</strong> now.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-destructive/10 text-destructive/80 hover:text-destructive transition-colors cursor-pointer shrink-0"
            aria-label="Close emergency modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Contacts grid */}
        <div className="p-6 grid gap-3">
          {KENYA_EMERGENCY_CONTACTS.map((contact) => {
            const { icon: Icon } = contact;
            return (
              <div
                key={contact.dialNumber}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-all",
                  contact.color
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="shrink-0 flex h-9 w-9 items-center justify-center rounded-lg bg-white/60 dark:bg-black/20">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-tight">{contact.name}</p>
                    <p className="text-xs opacity-70 leading-tight mt-0.5 line-clamp-2">{contact.description}</p>
                  </div>
                </div>
                <a
                  href={`tel:${contact.dialNumber}`}
                  className="shrink-0"
                  aria-label={`Call ${contact.name}`}
                >
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 bg-white/70 dark:bg-black/20 border-current/30 font-mono font-semibold text-xs hover:bg-white dark:hover:bg-black/40 whitespace-nowrap"
                  >
                    <Phone className="h-3 w-3" />
                    {contact.number}
                  </Button>
                </a>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 pb-6">
          <div className="rounded-xl bg-muted/60 border p-4 text-xs text-muted-foreground space-y-1">
            <p className="font-medium text-foreground">Important notice</p>
            <p>
              These numbers are provided for informational purposes. Always verify contact details with official sources.
              Haki Navigator is not an emergency service. In life-threatening situations, always call 999 or 112 first.
            </p>
          </div>
          <Button
            variant="outline"
            className="w-full mt-3"
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
