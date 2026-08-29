import { useState, useCallback } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CivicSearchBarProps {
  placeholder?: string;
  onSearch: (query: string) => void;
  className?: string;
  debounceMs?: number;
}

export function CivicSearchBar({
  placeholder = "Search notices, polls, consultations...",
  onSearch,
  className,
  debounceMs = 300,
}: CivicSearchBarProps) {
  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  // Debounced search
  const handleSearch = useCallback(
    (value: string) => {
      setQuery(value);
      const timer = setTimeout(() => {
        onSearch(value);
      }, debounceMs);
      return () => clearTimeout(timer);
    },
    [onSearch, debounceMs]
  );

  const handleClear = () => {
    setQuery("");
    onSearch("");
  };

  return (
    <div
      className={cn(
        "relative flex items-center gap-2 transition-all duration-200",
        isFocused && "ring-2 ring-primary/20 rounded-lg",
        className
      )}
    >
      <Search className="absolute left-3 h-4 w-4 text-muted-foreground pointer-events-none" />
      <Input
        type="text"
        placeholder={placeholder}
        value={query}
        onChange={(e) => handleSearch(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className="pl-9 pr-9 h-9 text-sm"
      />
      {query && (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={handleClear}
          className="absolute right-1"
          aria-label="Clear search"
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
