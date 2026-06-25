import { cn } from "@/lib/utils";
import {
  Landmark,
  Scale,
  Heart,
  GraduationCap,
  Briefcase,
  Building2,
  Banknote,
  Home,
  Globe,
  Sprout,
  Truck,
  Zap,
  Leaf,
  Users,
  Gift,
} from "lucide-react";

export type Domain =
  | "government"
  | "legal"
  | "healthcare"
  | "education"
  | "employment"
  | "business"
  | "finance"
  | "housing"
  | "immigration"
  | "agriculture"
  | "transport"
  | "utilities"
  | "environment"
  | "social"
  | "opportunity";

interface DomainConfig {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  className: string;
}

export const DOMAIN_CONFIG: Record<Domain, DomainConfig> = {
  government: { label: "Government", icon: Landmark, className: "domain-government" },
  legal: { label: "Legal & Justice", icon: Scale, className: "domain-legal" },
  healthcare: { label: "Healthcare", icon: Heart, className: "domain-healthcare" },
  education: { label: "Education", icon: GraduationCap, className: "domain-education" },
  employment: { label: "Employment", icon: Briefcase, className: "domain-employment" },
  business: { label: "Business", icon: Building2, className: "domain-business" },
  finance: { label: "Finance", icon: Banknote, className: "domain-finance" },
  housing: { label: "Housing & Land", icon: Home, className: "domain-housing" },
  immigration: { label: "Immigration", icon: Globe, className: "domain-immigration" },
  agriculture: { label: "Agriculture", icon: Sprout, className: "domain-government" },
  transport: { label: "Transport", icon: Truck, className: "domain-finance" },
  utilities: { label: "Utilities", icon: Zap, className: "domain-employment" },
  environment: { label: "Environment", icon: Leaf, className: "domain-healthcare" },
  social: { label: "Social Protection", icon: Users, className: "domain-education" },
  opportunity: { label: "Opportunities", icon: Gift, className: "domain-business" },
};

interface DomainBadgeProps {
  domain: Domain | string;
  size?: "sm" | "md";
  showIcon?: boolean;
  className?: string;
}

export function DomainBadge({ domain, size = "md", showIcon = true, className }: DomainBadgeProps) {
  const config = DOMAIN_CONFIG[domain as Domain] ?? {
    label: domain,
    icon: Landmark,
    className: "domain-government",
  };
  const { icon: Icon } = config;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
        config.className,
        className
      )}
    >
      {showIcon && <Icon className={cn("shrink-0", size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3")} />}
      {config.label}
    </span>
  );
}
