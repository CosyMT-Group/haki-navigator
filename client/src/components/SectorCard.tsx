import { useState } from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface SectorCardProps {
  name: string;
  icon: LucideIcon;
  color: string;
  onClick?: () => void;
  isLoading?: boolean;
  isActive?: boolean;
}

export function SectorCard({
  name,
  icon: Icon,
  color,
  onClick,
  isLoading = false,
  isActive = false,
}: SectorCardProps) {
  const [isHovering, setIsHovering] = useState(false);

  return (
    <button
      onClick={onClick}
      disabled={isLoading}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      className={cn(
        "relative group overflow-hidden rounded-lg border-2 p-6 transition-all duration-300 ease-out",
        "hover:shadow-lg hover:border-opacity-100",
        "active:scale-95",
        isActive
          ? "border-current bg-current/10 shadow-md"
          : "border-transparent bg-white hover:bg-opacity-100",
        isLoading && "opacity-60 cursor-not-allowed",
        !isLoading && "cursor-pointer"
      )}
      style={{
        transform: isHovering && !isLoading ? "translateY(-4px)" : "translateY(0)",
      }}
    >
      {/* Background gradient on hover */}
      <div
        className={cn(
          "absolute inset-0 opacity-0 transition-opacity duration-300",
          "bg-gradient-to-br from-transparent to-current/5",
          isHovering && !isLoading && "opacity-100"
        )}
      />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-3">
        {/* Icon with animation */}
        <div
          className={cn(
            "transition-all duration-300 ease-out",
            color,
            "p-3 rounded-lg",
            isHovering && !isLoading && "scale-110 rotate-6",
            isLoading && "animate-pulse"
          )}
        >
          <Icon className="h-6 w-6" />
        </div>

        {/* Text */}
        <div className="text-center">
          <p
            className={cn(
              "font-semibold text-sm transition-all duration-300",
              isHovering && !isLoading && "text-base"
            )}
          >
            {name}
          </p>
        </div>

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex gap-1">
            <div className="h-1.5 w-1.5 rounded-full bg-current animate-bounce" />
            <div
              className="h-1.5 w-1.5 rounded-full bg-current animate-bounce"
              style={{ animationDelay: "0.1s" }}
            />
            <div
              className="h-1.5 w-1.5 rounded-full bg-current animate-bounce"
              style={{ animationDelay: "0.2s" }}
            />
          </div>
        )}
      </div>

      {/* Hover border animation */}
      <div
        className={cn(
          "absolute inset-0 border-2 border-current rounded-lg opacity-0 transition-opacity duration-300",
          isHovering && !isLoading && "opacity-100"
        )}
        style={{
          animation: isHovering && !isLoading ? "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite" : "none",
        }}
      />
    </button>
  );
}

// Add pulse animation to global styles
export const sectorCardStyles = `
  @keyframes pulse {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: 0.5;
    }
  }
`;
