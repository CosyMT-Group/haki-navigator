import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Phone, Shield, Heart, Scale, Home, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmergencyContact {
  name: string;
  number: string;
  description: string;
  category: "police" | "medical" | "legal" | "domestic" | "mental_health" | "fire";
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

const EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    name: "Police Emergency",
    number: "999",
    description: "National Police Service — any emergency",
    category: "police",
    icon: Shield,
    color: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    name: "General Emergency",
    number: "112",
    description: "Universal emergency number (all networks)",
    category: "police",
    icon: AlertTriangle,
    color: "bg-red-50 text-red-700 border-red-200",
  },
  {
    name: "Ambulance / Medical",
    number: "0800 723 253",
    description: "Kenya Red Cross emergency medical services",
    category: "medical",
    icon: Heart,
    color: "bg-rose-50 text-rose-700 border-rose-200",
  },
  {
    name: "Gender Violence Hotline",
    number: "1195",
    description: "Domestic violence & gender-based violence support (24/7, free)",
    category: "domestic",
    icon: Home,
    color: "bg-purple-50 text-purple-700 border-purple-200",
  },
  {
    name: "Legal Aid Hotline",
    number: "0800 720 434",
    description: "National Legal Aid Service — free legal advice",
    category: "legal",
    icon: Scale,
    color: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    name: "Befrienders Kenya",
    number: "0800 723 253",
    description: "Mental health crisis support & suicide prevention",
    category: "mental_health",
    icon: Heart,
    color: "bg-teal-50 text-teal-700 border-teal-200",
  },
  {
    name: "Fire Brigade",
    number: "020 222 2181",
    description: "Nairobi City County Fire Department",
    category: "fire",
    icon: AlertTriangle,
    color: "bg-orange-50 text-orange-700 border-orange-200",
  },
  {
    name: "Child Helpline",
    number: "116",
    description: "Childline Kenya — child abuse & protection (free, 24/7)",
    category: "domestic",
    icon: Shield,
    color: "bg-pink-50 text-pink-700 border-pink-200",
  },
];

interface EmergencyModalProps {
  open: boolean;
  onClose: () => void;
}

export default function EmergencyModal({ open, onClose }: EmergencyModalProps) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto p-0">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-destructive/5 border-b border-destructive/20 px-6 py-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-destructive">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-destructive/10">
                <AlertTriangle className="h-4 w-4 animate-pulse" />
              </div>
              Emergency Contacts — Kenya
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground mt-1.5">
            If you or someone else is in immediate danger, call 999 or 112 now.
          </p>
        </div>

        {/* Contacts grid */}
        <div className="p-6 grid gap-3">
          {EMERGENCY_CONTACTS.map((contact) => {
            const { icon: Icon } = contact;
            return (
              <div
                key={contact.number}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-smooth",
                  contact.color
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="shrink-0 flex h-9 w-9 items-center justify-center rounded-lg bg-white/60">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-tight">{contact.name}</p>
                    <p className="text-xs opacity-70 leading-tight mt-0.5 line-clamp-1">{contact.description}</p>
                  </div>
                </div>
                <a
                  href={`tel:${contact.number.replace(/\s/g, "")}`}
                  className="shrink-0"
                >
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 bg-white/70 border-current/30 font-mono font-semibold text-xs hover:bg-white"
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
            <p>These numbers are provided for informational purposes. Always verify contact details with official sources. Haki Navigator is not an emergency service.</p>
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
