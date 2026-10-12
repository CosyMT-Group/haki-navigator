import React, { useState, useEffect } from "react";
import { trpc } from "../lib/trpc";
import { Dialog, DialogContent, DialogTitle, DialogClose } from "@/components/ui/dialog";
import { ShieldCheck, Lock, Smartphone, CheckCircle2, AlertCircle, RefreshCw, KeyRound, Fingerprint, X } from "lucide-react";

// Kenyan mobile numbers are stored/displayed only in +254 form, but
// citizens overwhelmingly type the familiar 07.../01... local format --
// accept any of 07XXXXXXXX, 01XXXXXXXX, 7XXXXXXXX/1XXXXXXXX, 254XXXXXXXXX
// or +254XXXXXXXXX and normalize all of them to the one canonical
// +254XXXXXXXXX shape before it ever reaches the backend.
function normalizeKenyanPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  let national: string | null = null;
  if (digits.length === 10 && (digits.startsWith("07") || digits.startsWith("01"))) {
    national = digits.slice(1);
  } else if (digits.length === 9 && (digits.startsWith("7") || digits.startsWith("1"))) {
    national = digits;
  } else if (digits.length === 12 && digits.startsWith("254")) {
    national = digits.slice(3);
  }
  if (!national || national.length !== 9) return null;
  return `+254${national}`;
}

// Kenyan National ID numbers are numeric, 6-8 digits.
function isValidNationalId(raw: string): boolean {
  return /^\d{6,8}$/.test(raw);
}

interface CipeIdentityVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  consultationId?: number;
  consultationTitle?: string;
  onVerified: (data: {
    verificationToken: string;
    verificationId: number;
    maskedNationalId: string;
    maskedPhone: string;
  }) => void;
}

export const CipeIdentityVerificationModal: React.FC<CipeIdentityVerificationModalProps> = ({
  isOpen,
  onClose,
  consultationId,
  consultationTitle,
  onVerified,
}) => {
  const [step, setStep] = useState<"credentials" | "otp" | "verified">("credentials");
  const [nationalId, setNationalId] = useState("");
  const [phone, setPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [verificationId, setVerificationId] = useState<number | null>(null);
  const [maskedPhone, setMaskedPhone] = useState("");
  const [maskedId, setMaskedId] = useState("");
  const [otpForManualEntry, setOtpForManualEntry] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(60);
  const [verifiedToken, setVerifiedToken] = useState("");

  const requestOtpMutation = trpc.cipe.requestIdentityOtp.useMutation({
    onSuccess: (data) => {
      setVerificationId(data.verificationId);
      setMaskedPhone(data.maskedPhone);
      setMaskedId(data.maskedNationalId);
      if (data.otpCode) {
        setOtpForManualEntry(data.otpCode);
      }
      setStep("otp");
      setErrorMsg(null);
      setResendTimer(60);
    },
    onError: (err) => {
      setErrorMsg(err.message || "Failed to dispatch verification OTP. Please try again.");
    },
  });

  const confirmOtpMutation = trpc.cipe.confirmIdentityOtp.useMutation({
    onSuccess: (data) => {
      setVerifiedToken(data.verificationToken);
      setStep("verified");
      setErrorMsg(null);
    },
    onError: (err) => {
      setErrorMsg(err.message || "Invalid OTP code. Please check your SMS and retry.");
    },
  });

  useEffect(() => {
    let timer: any;
    if (step === "otp" && resendTimer > 0) {
      timer = setInterval(() => setResendTimer((prev) => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [step, resendTimer]);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (step === "verified" && verifiedToken && verificationId) {
      const timer = setTimeout(() => {
        handleComplete();
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [step, verifiedToken, verificationId]);

  const handleRequestOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!isValidNationalId(nationalId)) {
      setErrorMsg("Enter a valid National ID number (6-8 digits, numbers only).");
      return;
    }
    const normalizedPhone = normalizeKenyanPhone(phone);
    if (!normalizedPhone) {
      setErrorMsg("Enter a valid Kenyan mobile number, e.g. 0712345678 or +254712345678.");
      return;
    }

    requestOtpMutation.mutate({
      nationalId: nationalId.trim(),
      phoneNumber: normalizedPhone,
      consultationId,
    });
  };

  const handleConfirmOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!verificationId) return;
    if (otpCode.length !== 6) {
      setErrorMsg("Please enter the complete 6-digit OTP code.");
      return;
    }

    confirmOtpMutation.mutate({
      verificationId,
      otpCode: otpCode.trim(),
      consultationId,
    });
  };

  const handleAutoFillOtp = () => {
    if (otpForManualEntry) {
      setOtpCode(otpForManualEntry);
      setErrorMsg(null);
    }
  };

  const handleComplete = () => {
    if (verificationId && verifiedToken) {
      onVerified({
        verificationToken: verifiedToken,
        verificationId,
        maskedNationalId: maskedId,
        maskedPhone,
      });
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        showCloseButton={false}
        className="max-w-lg w-full p-0 gap-0 rounded-2xl border-0"
      >
        <DialogTitle className="sr-only">Participation Verification</DialogTitle>
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-800 p-6 text-white relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-white/10 backdrop-blur-md rounded-xl border border-white/20">
                <ShieldCheck className="w-6 h-6 text-emerald-200" />
              </div>
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-emerald-200">
                  CIPE Identity Standard
                </span>
                <h3 className="text-lg font-bold">Participation Verification</h3>
              </div>
            </div>
            <DialogClose asChild>
              <button
                aria-label="Close verification dialog"
                className="text-white/70 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </DialogClose>
          </div>
          {consultationTitle && (
            <p className="mt-3 text-xs text-emerald-100 line-clamp-1 bg-black/20 px-3 py-1.5 rounded-lg border border-white/10">
              Target: <span className="font-medium text-white">{consultationTitle}</span>
            </p>
          )}
        </div>

        {/* Content Body */}
        <div className="p-6">
          {/* Privacy & One-Person One-Vote Guarantee Banner */}
          <div className="mb-6 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 rounded-xl p-4 text-xs text-emerald-900 dark:text-emerald-300">
            <div className="flex items-start space-x-2.5">
              <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-emerald-950 dark:text-emerald-200 mb-0.5">
                  Privacy by Design & Defensibility Guarantee
                </p>
                <p className="leading-relaxed opacity-90">
                  Your National ID and Phone number are protected using cryptographic SHA-256 zero-knowledge hashes.
                  <strong> No raw ID or phone number is ever stored in plain text or exposed publicly.</strong> Verification strictly enforces <em>One Verified Person, One Participation</em>.
                </p>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="mb-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 rounded-xl p-3 text-xs text-rose-700 dark:text-rose-300 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Step 1: Credentials Entry */}
          {step === "credentials" && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  1. National ID Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Fingerprint className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={nationalId}
                    onChange={(e) => setNationalId(e.target.value.replace(/\D/g, "").slice(0, 8))}
                    placeholder="e.g. 28475912"
                    maxLength={8}
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:text-white"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  6-8 digits. Used solely to verify unique Kenyan citizenship or residence.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  2. Mobile Phone Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Smartphone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/[^\d+]/g, "").slice(0, 13))}
                    placeholder="e.g. 0712345678 or +254712345678"
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:text-white"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Stored and displayed as +254. 07.../01... is converted automatically.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={requestOtpMutation.isPending}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all flex items-center space-x-2 disabled:opacity-50"
                >
                  {requestOtpMutation.isPending ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Sending OTP...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Request Verification OTP</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Step 2: OTP Entry */}
          {step === "otp" && (
            <form onSubmit={handleConfirmOtp} className="space-y-4">
              <div className="bg-slate-100 dark:bg-slate-800/60 rounded-xl p-3 text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <div>
                  <span className="text-slate-500">OTP Sent To: </span>
                  <span className="font-semibold text-slate-900 dark:text-white">{maskedPhone}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500">Identity: </span>
                  <span className="font-mono text-slate-900 dark:text-white">{maskedId}</span>
                </div>
              </div>

              {otpForManualEntry && (
                <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 rounded-xl p-3 text-xs text-amber-900 dark:text-amber-300 space-y-2">
                  <p className="leading-relaxed opacity-90">
                    SMS delivery is not yet configured for this environment. Your verification code is provided below for manual entry — this does not yet confirm possession of the phone number.
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <KeyRound className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Verification Code: <strong className="font-mono text-amber-950 dark:text-amber-100 text-sm tracking-widest">{otpForManualEntry}</strong></span>
                    </div>
                    <button
                      type="button"
                      onClick={handleAutoFillOtp}
                      className="px-2.5 py-1 bg-amber-200 dark:bg-amber-800 hover:bg-amber-300 rounded-lg font-semibold text-[11px] transition-colors"
                    >
                      Auto-fill
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Enter 6-Digit One-Time Password (OTP)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="849201"
                  className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep("credentials")}
                  className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                >
                  ← Edit Credentials
                </button>

                <div className="flex items-center space-x-3">
                  {resendTimer > 0 ? (
                    <span className="text-xs text-slate-400">Resend in {resendTimer}s</span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRequestOtp}
                      className="text-xs text-emerald-600 hover:underline font-medium"
                    >
                      Resend OTP
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={confirmOtpMutation.isPending || otpCode.length !== 6}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all flex items-center space-x-1.5 disabled:opacity-50"
                  >
                    {confirmOtpMutation.isPending ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Verifying...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Verify & Proceed</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Step 3: Verified Badge */}
          {step === "verified" && (
            <div className="text-center py-4 space-y-4">
              <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/50 rounded-full flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400 shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  Identity Verification Complete!
                </h4>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
                  ✓ Ticket signed. Automatically submitting your preserved response...
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/50 text-left text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Verified ID Mask:</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-white">{maskedId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Verified Phone Mask:</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-white">{maskedPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Verification Token:</span>
                  <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 truncate max-w-[200px]">
                    {verifiedToken}
                  </span>
                </div>
              </div>

              <button
                onClick={handleComplete}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center space-x-2"
              >
                <span>Continue Official Contribution</span>
                <CheckCircle2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
