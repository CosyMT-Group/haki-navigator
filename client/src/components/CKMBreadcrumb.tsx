/**
 * CKMBreadcrumb — Reusable breadcrumb for all CKM entity detail pages.
 * Renders a consistent navigation trail: Home > Section > Entity Name
 * Used by WorkflowDetail, OrganisationDetail, KnowledgeBase, and any future entity pages.
 */
import { Link } from "wouter";
import { ChevronRight, Home } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface CKMBreadcrumbProps {
  items: BreadcrumbItem[];
}

export function CKMBreadcrumb({ items }: CKMBreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-gray-500 flex-wrap">
      <Link href="/" className="flex items-center gap-1 hover:text-gray-800 transition-colors">
        <Home className="w-3.5 h-3.5" />
        <span className="sr-only">Home</span>
      </Link>
      {items.map((item, index) => (
        <span key={index} className="flex items-center gap-1">
          <ChevronRight className="w-3.5 h-3.5 text-gray-300 flex-shrink-0" />
          {item.href && index < items.length - 1 ? (
            <Link href={item.href} className="hover:text-gray-800 transition-colors truncate max-w-[160px]">
              {item.label}
            </Link>
          ) : (
            <span className={index === items.length - 1 ? "text-gray-900 font-medium truncate max-w-[200px]" : "truncate max-w-[160px]"}>
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
