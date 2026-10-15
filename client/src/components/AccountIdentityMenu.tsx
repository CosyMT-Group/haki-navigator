import { getLoginUrl } from "@/const";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { BookOpen, Building2, CircleAlert, ExternalLink, FlaskConical, House, LogOut, PlusCircle, Settings, ShieldCheck, User, Users } from "lucide-react";
import { Link } from "wouter";

type AccountUser = {
  name?: string | null;
  email?: string | null;
  role?: string | null;
} | null | undefined;

interface AccountIdentityMenuProps {
  user: AccountUser;
  isAuthenticated: boolean;
  onLogout: () => void;
  compact?: boolean;
  // auth.me's first-ever fetch (a hard page load, no cached session state)
  // is indistinguishable from "signed out" by isAuthenticated alone --
  // without this, a real signed-in user briefly/sometimes saw "Sign in"
  // on every load. While the real answer is still in flight, render a
  // neutral placeholder instead of asserting a state we don't know yet.
  loading?: boolean;
}

function getInitials(name?: string | null) {
  return name
    ? name.split(" ").map(part => part[0]).join("").toUpperCase().slice(0, 2)
    : "HN";
}

function getSafeBrandColor(value?: string | null) {
  return value && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? value : undefined;
}

/**
 * One account control for every authenticated session.
 *
 * The user remains the authentication principal. When that user is the
 * canonical owner of a claimed business profile, the control changes its
 * identity treatment and exposes the existing organization dashboard rather
 * than creating a second session or a parallel organization-account model.
 */
export function AccountIdentityMenu({ user, isAuthenticated, onLogout, compact = false, loading = false }: AccountIdentityMenuProps) {
  const ownedOrganization = trpc.businesses.getMyBusinessDashboard.useQuery(undefined, {
    enabled: isAuthenticated,
    staleTime: 5 * 60_000,
    retry: 0,
  });
  // The canonical OIC authorization boundary — re-derived server-side from
  // ctx.user.id on every load, never inferred from ownedOrganization above.
  // This is deliberately a second, independent query rather than reusing
  // ownedOrganization's presence: if organization access ever moves from
  // "user owns the org" to "user has a role within the org", only
  // getMyOicAuthorization needs to change, and every surface that gates on
  // it (this menu, the OIC shell itself) updates automatically.
  const oicAuthorization = trpc.businesses.getMyOicAuthorization.useQuery(undefined, {
    enabled: isAuthenticated,
    staleTime: 5 * 60_000,
    retry: 0,
  });
  // /institution/dashboard previously had no discoverable link anywhere in
  // the app — an institution administrator had no way to find their own
  // workspace short of typing the URL directly (MASTER/10 Track 6).
  const ownedInstitution = trpc.institutions.getDashboard.useQuery(undefined, {
    enabled: isAuthenticated,
    staleTime: 5 * 60_000,
    retry: 0,
  });

  if (!isAuthenticated && loading) {
    return (
      <div
        aria-hidden
        className={cn(
          "animate-pulse rounded-xl bg-muted flex-shrink-0",
          compact ? "h-8 w-16" : "h-9 w-24"
        )}
      />
    );
  }

  if (!isAuthenticated) {
    return (
      <Button
        size="sm"
        className={cn(
          "rounded-xl flex-shrink-0 h-8 px-3 text-xs",
          compact
            ? "bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
            : "bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
        )}
        onClick={() => { window.location.href = getLoginUrl(); }}
      >
        Sign in
      </Button>
    );
  }

  const profile = ownedOrganization.data?.profile;
  const isOrganizationIdentity = Boolean(profile);
  const brandColor = getSafeBrandColor(profile?.primaryColor);
  const organizationLabel = profile?.tradingName || profile?.name;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "relative flex-shrink-0 transition-transform duration-150 active:scale-95",
            isOrganizationIdentity ? "h-10 w-10 rounded-xl" : "h-8 w-8 rounded-full",
            compact && !isOrganizationIdentity && "h-8 w-8"
          )}
          aria-label={isOrganizationIdentity ? `${organizationLabel} organization menu` : "Account menu"}
          aria-busy={ownedOrganization.isLoading}
        >
          {isOrganizationIdentity ? (
            <span
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border bg-white shadow-sm"
              style={brandColor ? { borderColor: brandColor } : undefined}
            >
              <Avatar className="h-7 w-7 rounded-lg">
                {profile?.logoUrl && <AvatarImage src={profile.logoUrl} alt={`${organizationLabel} logo`} />}
                <AvatarFallback
                  className="rounded-lg text-white"
                  style={brandColor ? { backgroundColor: brandColor } : undefined}
                >
                  <Building2 className="h-4 w-4" />
                </AvatarFallback>
              </Avatar>
            </span>
          ) : (
            <Avatar className="h-7 w-7">
              <AvatarFallback className={cn("text-xs font-bold", compact ? "bg-indigo-600 text-white" : "bg-primary text-primary-foreground")}>
                {getInitials(user?.name)}
              </AvatarFallback>
            </Avatar>
          )}
          {isOrganizationIdentity && <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background bg-emerald-500" aria-label="Organization identity active" />}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64 rounded-2xl p-1.5">
        {isOrganizationIdentity ? (
          <>
            <div className="flex items-center gap-3 px-2.5 py-2.5">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-white"
                style={brandColor ? { borderColor: brandColor } : undefined}
              >
                <Avatar className="h-8 w-8 rounded-lg">
                  {profile?.logoUrl && <AvatarImage src={profile.logoUrl} alt="" />}
                  <AvatarFallback className="rounded-lg text-white" style={brandColor ? { backgroundColor: brandColor } : undefined}>
                    <Building2 className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
              </div>
              <div className="min-w-0">
                <p className="break-words text-sm font-bold text-foreground">{organizationLabel}</p>
                <p className="truncate text-xs text-muted-foreground">Organization identity · {profile?.claimStatus}</p>
              </div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/business/dashboard"><House className="mr-2 h-4 w-4" />Organization workspace</Link>
            </DropdownMenuItem>
            {oicAuthorization.data?.authorized && (
              <DropdownMenuItem asChild>
                <Link href="/business/intelligence"><ShieldCheck className="mr-2 h-4 w-4" />View Organization Intelligence</Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem asChild>
              <Link href={`/directory/${profile?.slug}`}><ExternalLink className="mr-2 h-4 w-4" />Public organization profile</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        ) : (
          <>
            <div className="px-2.5 py-2">
              <p className="truncate text-sm font-medium text-foreground">{user?.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            </div>
            <DropdownMenuSeparator />
            {!ownedOrganization.isLoading && !ownedOrganization.data?.profile && (
              <>
                <p className="px-2.5 pt-1 pb-0.5 text-xs font-medium text-muted-foreground">Represent an organization on HAKI</p>
                <DropdownMenuItem asChild>
                  <Link href="/directory"><Building2 className="mr-2 h-4 w-4" />Claim an existing organization listing</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/organizations/register"><PlusCircle className="mr-2 h-4 w-4" />Register a new organization</Link>
                </DropdownMenuItem>
              </>
            )}
          </>
        )}

        <DropdownMenuItem asChild>
          <Link href="/profile"><User className="mr-2 h-4 w-4" />Personal profile</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings"><Settings className="mr-2 h-4 w-4" />Settings</Link>
        </DropdownMenuItem>
        {/* My Journeys moved here from the main nav's 11-item list (real
            feedback: that list needed trimming to the 6 real pillars +
            Knowledge) -- this is a personal, account-scoped workspace item,
            the same category as Household and Personal profile right next
            to it, not top-level discovery nav. */}
        <DropdownMenuItem asChild>
          <Link href="/my-journeys"><BookOpen className="mr-2 h-4 w-4" />My journeys</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/household"><Users className="mr-2 h-4 w-4" />Household</Link>
        </DropdownMenuItem>
        {ownedInstitution.data?.institution && (
          <DropdownMenuItem asChild>
            <Link href="/institution/dashboard"><Building2 className="mr-2 h-4 w-4" />Institution workspace</Link>
          </DropdownMenuItem>
        )}
        {ownedOrganization.isLoading && (
          <DropdownMenuItem disabled>
            <Building2 className="mr-2 h-4 w-4" />Checking organization access…
          </DropdownMenuItem>
        )}
        {ownedOrganization.isError && (
          <DropdownMenuItem disabled>
            <CircleAlert className="mr-2 h-4 w-4" />Organization access unavailable
          </DropdownMenuItem>
        )}
        {user?.role === "admin" && (
          <DropdownMenuItem asChild>
            <Link href="/admin"><Building2 className="mr-2 h-4 w-4" />Administration</Link>
          </DropdownMenuItem>
        )}
        {/* Development investigation path into the real 7-screen OIC layer
            for any organization, not just one this admin owns. What happens
            after the click is decided entirely server-side by
            resolveOicViewTarget (real membership/claim, or the
            ORGANIZATION_ANALYTICS_DEV_ACCESS flag, which is hard-disabled in
            production) -- this link never grants access on its own. */}
        {user?.role === "admin" && (
          <DropdownMenuItem asChild>
            <Link href="/business/intelligence"><FlaskConical className="mr-2 h-4 w-4" />View Analytics</Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={onLogout}>
          <LogOut className="mr-2 h-4 w-4" />Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
