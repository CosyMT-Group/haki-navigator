import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Compass,
  AlertTriangle,
  Menu,
  User,
  Home,
  BookOpen,
  Briefcase,
  Users,
  LogOut,
  ChevronRight,
  X,
  ShieldCheck,
  Zap,
  MapPin,
} from "lucide-react";
import { cn } from "@/lib/utils";
import EmergencyModal from "./EmergencyModal";

const NAV_LINKS = [
  { href: "/navigate", label: "Navigate", icon: Compass },
  { href: "/my-journeys", label: "My Journeys", icon: BookOpen },
  { href: "/opportunities", label: "Opportunities", icon: Briefcase },
  { href: "/household", label: "Household", icon: Users },
];

interface AppLayoutProps {
  children: React.ReactNode;
  className?: string;
}

export default function AppLayout({ children, className }: AppLayoutProps) {
  const [location] = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "HN";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Top Navigation ── */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/95 backdrop-blur-sm">
        <div className="container flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Compass className="h-4.5 w-4.5" />
            </div>
            <span className="font-display font-semibold text-lg tracking-tight text-foreground">
              Haki Navigator
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map(({ href, label }) => (
              <Link key={href} href={href}>
                <span
                  className={cn(
                    "px-3.5 py-2 rounded-lg text-sm font-medium transition-smooth cursor-pointer",
                    location === href || location.startsWith(href + "/")
                      ? "bg-primary/8 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  {label}
                </span>
              </Link>
            ))}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {/* Emergency button — routes to full emergency page */}
            <Link href="/emergency">
              <Button
                variant="ghost"
                size="sm"
                className="hidden sm:flex items-center gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/8 border border-destructive/20"
              >
                <AlertTriangle className="h-3.5 w-3.5 animate-pulse-ring" />
                <span className="text-xs font-semibold">Emergency</span>
              </Button>
            </Link>

            {/* Auth */}
            {isAuthenticated && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-2 px-2">
                    <Avatar className="h-7 w-7">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:block text-sm font-medium max-w-24 truncate">
                      {user.name?.split(" ")[0] ?? "Account"}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <div className="px-3 py-2">
                    <p className="text-sm font-medium truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="cursor-pointer">
                      <User className="h-4 w-4" />
                      Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/my-journeys" className="cursor-pointer">
                      <BookOpen className="h-4 w-4" />
                      My Journeys
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/household" className="cursor-pointer">
                      <Users className="h-4 w-4" />
                      Household
                    </Link>
                  </DropdownMenuItem>
                  {user.role === "admin" && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/admin" className="cursor-pointer">
                          <ShieldCheck className="h-4 w-4" />
                          Admin Dashboard
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => logout()}
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                size="sm"
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => (window.location.href = getLoginUrl())}
              >
                Sign in
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            )}

            {/* Mobile menu */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden h-8 w-8">
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 p-0">
                <div className="flex items-center justify-between px-5 py-4 border-b">
                  <span className="font-display font-semibold">Menu</span>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setMobileOpen(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <nav className="p-4 space-y-1">
                  {NAV_LINKS.map(({ href, label, icon: Icon }) => (
                    <Link key={href} href={href} onClick={() => setMobileOpen(false)}>
                      <div
                        className={cn(
                          "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-smooth cursor-pointer",
                          location === href
                            ? "bg-primary/8 text-primary"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        {label}
                      </div>
                    </Link>
                  ))}
                  <div className="pt-2 border-t mt-2">
                    <Link href="/emergency" onClick={() => setMobileOpen(false)}>
                      <div className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-destructive hover:bg-destructive/8 transition-smooth cursor-pointer">
                        <AlertTriangle className="h-4 w-4" />
                        Emergency Help
                      </div>
                    </Link>
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className={cn("flex-1 pb-16 md:pb-0", className)}>
        {children}
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border/60 bg-muted/30 py-8 mt-auto">
        <div className="container">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Compass className="h-3.5 w-3.5" />
              </div>
              <div>
                <p className="text-sm font-semibold font-display">Haki Navigator</p>
                <p className="text-xs text-muted-foreground">Kenya's life-navigation platform</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <Link href="/navigate" className="hover:text-foreground transition-smooth animated-underline">Navigate</Link>
              <Link href="/opportunities" className="hover:text-foreground transition-smooth animated-underline">Opportunities</Link>
              <Link href="/my-journeys" className="hover:text-foreground transition-smooth animated-underline">My Journeys</Link>
              <span className="text-destructive font-medium cursor-pointer hover:text-destructive/80 transition-smooth" onClick={() => setEmergencyOpen(true)}>
                Emergency: 999 / 112
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Guidance is informational only. Always verify with official sources.
            </p>
          </div>
        </div>
      </footer>

      {/* ── Persistent Mobile Bottom Nav ── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-sm border-t border-border/60">
        <div className="grid grid-cols-5 h-16">
          {[
            { href: "/", label: "Home", icon: Home },
            { href: "/navigate", label: "Navigate", icon: Compass },
            { href: "/my-journeys", label: "Journeys", icon: BookOpen },
            { href: "/opportunities", label: "Grants", icon: Briefcase },
          ].map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href}>
              <div className={cn(
                "flex flex-col items-center justify-center h-full gap-1 text-[10px] font-medium transition-colors",
                location === href || (href !== "/" && location.startsWith(href))
                  ? "text-primary"
                  : "text-muted-foreground"
              )}>
                <Icon className="h-5 w-5" />
                {label}
              </div>
            </Link>
          ))}
          {/* Emergency — always red, always prominent */}
          <Link href="/emergency">
            <div className={cn(
              "flex flex-col items-center justify-center h-full gap-1 text-[10px] font-bold transition-colors",
              location === "/emergency" ? "text-destructive" : "text-destructive/70"
            )}>
              <div className="relative">
                <AlertTriangle className="h-5 w-5" />
                <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-destructive animate-pulse" />
              </div>
              SOS
            </div>
          </Link>
        </div>
      </nav>

      {/* Emergency Modal (legacy fallback) */}
      <EmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
    </div>
  );
}
