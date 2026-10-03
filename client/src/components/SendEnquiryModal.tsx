import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Send, MessageCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useToast } from "@/hooks/use-toast";

interface SendEnquiryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  businessProfileId: number;
  businessName: string;
}

export default function SendEnquiryModal({
  open,
  onOpenChange,
  businessProfileId,
  businessName,
}: SendEnquiryModalProps) {
  const { toast } = useToast();
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const inquiryMutation = trpc.businesses.submitInquiry.useMutation({
    onSuccess: () => {
      toast({
        title: "Enquiry sent",
        description: `Your message was sent to ${businessName}. They can reply to the email you provided.`,
      });
      onOpenChange(false);
      setSenderName(""); setSenderEmail(""); setSenderPhone(""); setSubject(""); setMessage("");
    },
    onError: (err) => {
      toast({
        title: "Couldn't send your enquiry",
        description: err.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    inquiryMutation.mutate({
      businessProfileId,
      senderName,
      senderEmail,
      senderPhone: senderPhone || undefined,
      subject: subject || undefined,
      message,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl p-6">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] uppercase font-extrabold gap-1 py-0.5">
              <MessageCircle className="w-3 h-3 text-emerald-600" />
              Direct Enquiry
            </Badge>
          </div>
          <DialogTitle className="text-xl font-black uppercase tracking-tight text-slate-900 pt-1">
            Send an Enquiry
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Message <span className="font-bold text-slate-800">{businessName}</span> directly. They'll see this in their HAKI dashboard and can reply to your email.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-slate-800">Your Name *</Label>
              <Input
                placeholder="e.g. Jane Wanjiru"
                required
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="h-9 text-xs bg-slate-50"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-slate-800">Phone (optional)</Label>
              <Input
                placeholder="+254 7XX XXX XXX"
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                className="h-9 text-xs bg-slate-50"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-slate-800">Your Email *</Label>
            <Input
              type="email"
              placeholder="you@example.com"
              required
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              className="h-9 text-xs bg-slate-50"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-slate-800">Subject (optional)</Label>
            <Input
              placeholder="e.g. Pricing for a 3-bedroom survey"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="h-9 text-xs bg-slate-50"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-slate-800">Your Message *</Label>
            <Textarea
              placeholder="What would you like to ask or request?"
              required
              minLength={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="text-xs min-h-[100px] bg-slate-50"
            />
          </div>

          <Button
            type="submit"
            disabled={!senderName.trim() || !senderEmail.trim() || message.trim().length < 5 || inquiryMutation.isPending}
            className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 font-bold uppercase tracking-wider text-xs gap-2"
          >
            <Send className="w-4 h-4" />
            {inquiryMutation.isPending ? "Sending..." : "Send Enquiry"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
