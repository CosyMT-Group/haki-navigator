import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FilterTransitionProps {
  children: ReactNode;
  isLoading?: boolean;
  className?: string;
}

export function FilterTransition({
  children,
  isLoading = false,
  className,
}: FilterTransitionProps) {
  return (
    <div
      className={cn(
        "transition-all duration-300 ease-out",
        isLoading && "opacity-60 pointer-events-none",
        className
      )}
      style={{
        animation: isLoading
          ? "fadeInScale 0.3s ease-out"
          : "fadeInScale 0.3s ease-out",
      }}
    >
      {children}
      <style>{`
        @keyframes fadeInScale {
          from {
            opacity: 0;
            transform: scale(0.98);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>
    </div>
  );
}
