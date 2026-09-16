import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocalServiceProgress } from "@/hooks/useLocalServiceProgress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { User, MapPin, Phone, Globe, Save, Loader2, ArrowRight, AlertTriangle, BookOpen } from "lucide-react";
import { getLoginUrl } from "@/const";
import { Link, useLocation } from "wouter";
import { KENYA_COUNTIES } from "@/lib/kenyaCounties";

// Small teaser connecting Profile to real local Track state (see
// useLocalServiceProgress) -- so a guest's Profile reflects something real
// instead of only ever being a sign-in wall.
function LocalProgressTeaser() {
  const { progress } = useLocalServiceProgress();
  if (progress.length === 0) return null;
  return (
    <Link href="/my-journeys" className="block">
      <div className="flex items-center gap-2.5 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm hover:border-primary/30 transition-smooth">
        <BookOpen className="h-4 w-4 text-primary shrink-0" />
        <span className="text-foreground">
          {progress.length} service{progress.length === 1 ? "" : "s"} in progress on this device
        </span>
        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground ml-auto shrink-0" />
      </div>
    </Link>
  );
}

export default function Profile() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();

  const utils = trpc.useUtils();
  const profileQuery = trpc.profile.get.useQuery(undefined, { enabled: isAuthenticated });
  const updateMutation = trpc.profile.update.useMutation({
    onSuccess: () => {
      toast.success("Profile updated.");
      // auth.me backs the header avatar/name -- without this the header
      // kept showing the stale name until an unrelated navigation happened
      // to refetch it.
      utils.auth.me.invalidate();
      utils.profile.get.invalidate();
    },
    onError: () => toast.error("Failed to update profile."),
  });

  const [form, setForm] = useState({
    name: "",
    county: "",
    phoneNumber: "",
    preferredLanguage: "en",
  });

  useEffect(() => {
    if (profileQuery.data) {
      setForm({
        name: profileQuery.data.name ?? "",
        // Stage 3 civic-integrity fix: an unset county silently pre-filled
        // this editable form with "Nairobi" -- a user who saved without
        // noticing would have their profile set to a county they never
        // actually chose. The Select already has a real "Select your
        // county" placeholder for the empty case; no need for a guessed default.
        county: (profileQuery.data as any).county ?? "",
        phoneNumber: (profileQuery.data as any).phoneNumber ?? "",
        preferredLanguage: (profileQuery.data as any).preferredLanguage ?? "en",
      });
    }
  }, [profileQuery.data]);

  if (loading) {
    return (
        <div className="container py-12 max-w-xl mx-auto space-y-4">
          <div className="h-24 rounded-2xl skeleton" />
          <div className="h-64 rounded-2xl skeleton" />
        </div>
    );
  }

  if (!isAuthenticated) {
    return (
        <div className="container py-20 max-w-md mx-auto text-center space-y-4">
          <div className="flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/8">
              <User className="h-8 w-8 text-primary" />
            </div>
          </div>
          <h1 className="font-display text-2xl font-semibold">Your Profile</h1>
          <p className="text-muted-foreground">Sign in to manage your profile and preferences.</p>
          <Button
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => (window.location.href = getLoginUrl("/profile"))}
          >
            Sign in
            <ArrowRight className="h-4 w-4" />
          </Button>
          <div className="pt-2 text-left">
            <LocalProgressTeaser />
          </div>
        </div>
    );
  }

  const initials = user?.name
    ? user.name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : "HN";

  return (
      <div className="container py-8 max-w-xl mx-auto space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-foreground">Profile</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Your profile helps us personalise guidance for your county and situation.
          </p>
        </div>

        {/* Avatar card */}
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="bg-primary/10 text-primary text-xl font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-foreground">{user?.name}</p>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </CardContent>
        </Card>

        {/* Profile form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {profileQuery.isError && (
              <div className="flex items-start gap-2.5 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm">
                <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                <div>
                  <p className="text-foreground font-medium">Couldn't load your saved profile.</p>
                  <p className="text-muted-foreground text-xs mt-0.5">
                    Saving now could overwrite your real details with blanks -- fix this first.
                  </p>
                  <Button variant="outline" size="sm" className="mt-2" onClick={() => profileQuery.refetch()}>
                    Try again
                  </Button>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Your full name"
                disabled={profileQuery.isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="county" className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                County
              </Label>
              <Select
                value={form.county}
                onValueChange={(v) => setForm((f) => ({ ...f, county: v }))}
                disabled={profileQuery.isLoading}
              >
                <SelectTrigger id="county">
                  <SelectValue placeholder="Select your county" />
                </SelectTrigger>
                <SelectContent>
                  {KENYA_COUNTIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone" className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                Phone Number
              </Label>
              <Input
                id="phone"
                value={form.phoneNumber}
                onChange={(e) => setForm((f) => ({ ...f, phoneNumber: e.target.value }))}
                placeholder="+254 7XX XXX XXX"
                type="tel"
                disabled={profileQuery.isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="language" className="flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5" />
                Preferred Language
              </Label>
              <Select
                value={form.preferredLanguage}
                onValueChange={(v) => setForm((f) => ({ ...f, preferredLanguage: v }))}
                disabled={profileQuery.isLoading}
              >
                <SelectTrigger id="language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="sw">Kiswahili</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              className="w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => updateMutation.mutate(form)}
              disabled={updateMutation.isPending || profileQuery.isLoading || profileQuery.isError}
            >
              {updateMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save changes
            </Button>
          </CardContent>
        </Card>
      </div>
  );
}
