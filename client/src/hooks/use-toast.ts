import { toast as sonnerToast } from "sonner";

interface ToastProps {
  title?: string;
  description?: string;
  variant?: "default" | "destructive";
}

export function useToast() {
  const toast = ({ title, description, variant }: ToastProps) => {
    const options = {
      description: description,
    };

    if (variant === "destructive") {
      sonnerToast.error(title || "Error", options);
    } else {
      sonnerToast.success(title || "Success", options);
    }
  };

  return {
    toast,
  };
}
