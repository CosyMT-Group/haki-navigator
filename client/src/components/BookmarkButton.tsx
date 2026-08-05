import { useState, useEffect } from "react";
import { Heart, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface BookmarkButtonProps {
  businessId: number;
  businessName: string;
  businessCategory?: string;
  businessImage?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function BookmarkButton({
  businessId,
  businessName,
  businessCategory,
  businessImage,
  className,
  size = "md",
}: BookmarkButtonProps) {
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Check if business is bookmarked
  const { data: bookmarked } = trpc.bookmarks.isBookmarked.useQuery(
    { businessId },
    { enabled: !!businessId }
  );

  useEffect(() => {
    if (bookmarked !== undefined) {
      setIsBookmarked(bookmarked);
    }
  }, [bookmarked]);

  // Add bookmark mutation
  const addBookmarkMutation = trpc.bookmarks.addBookmark.useMutation({
    onSuccess: () => {
      setIsBookmarked(true);
      toast.success(`${businessName} added to bookmarks`);
    },
    onError: (error) => {
      if (error.message.includes("already bookmarked")) {
        toast.info(`${businessName} is already bookmarked`);
      } else {
        toast.error("Failed to bookmark business");
      }
    },
  });

  // Remove bookmark mutation
  const removeBookmarkMutation = trpc.bookmarks.removeBookmark.useMutation({
    onSuccess: () => {
      setIsBookmarked(false);
      toast.success(`${businessName} removed from bookmarks`);
    },
    onError: () => {
      toast.error("Failed to remove bookmark");
    },
  });

  const handleBookmarkToggle = async () => {
    setIsLoading(true);
    try {
      if (isBookmarked) {
        await removeBookmarkMutation.mutateAsync({ businessId });
      } else {
        await addBookmarkMutation.mutateAsync({
          businessId,
          businessName,
          businessCategory,
          businessImage,
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
  };

  const iconSizes = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleBookmarkToggle}
      disabled={isLoading}
      className={cn(
        sizeClasses[size],
        "transition-all duration-200 hover:scale-110",
        isBookmarked && "text-red-500 hover:text-red-600",
        !isBookmarked && "text-muted-foreground hover:text-foreground",
        className
      )}
      title={isBookmarked ? "Remove from bookmarks" : "Add to bookmarks"}
    >
      {isLoading ? (
        <Loader2 className={cn(iconSizes[size], "animate-spin")} />
      ) : (
        <Heart
          className={cn(iconSizes[size], isBookmarked && "fill-current")}
        />
      )}
    </Button>
  );
}
