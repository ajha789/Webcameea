import { useState, useEffect } from "react";
import { CheckCircle, XCircle, Info, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ToastNotificationProps {
  message: string;
  type?: "success" | "error" | "info";
  duration?: number;
  onClose: () => void;
}

export default function ToastNotification({ 
  message, 
  type = "info", 
  duration = 3000, 
  onClose 
}: ToastNotificationProps) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onClose, 300); // Allow time for exit animation
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const icons = {
    success: CheckCircle,
    error: XCircle,
    info: Info,
  };

  const Icon = icons[type];

  return (
    <div className={cn(
      "bg-card border rounded-md p-4 shadow-lg max-w-sm slide-in",
      type === "success" && "border-green-500",
      type === "error" && "border-red-500",
      type === "info" && "border-blue-500",
      !isVisible && "opacity-0 transform translate-x-full"
    )}>
      <div className="flex items-center space-x-3">
        <Icon className={cn(
          "w-4 h-4",
          type === "success" && "text-green-500",
          type === "error" && "text-red-500",
          type === "info" && "text-blue-500"
        )} />
        <span className="text-sm flex-1">{message}</span>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => {
            setIsVisible(false);
            setTimeout(onClose, 300);
          }}
          data-testid="button-close-toast"
        >
          <X className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}
