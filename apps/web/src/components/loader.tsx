import type React from "react";
import { Loader2 } from "@/components/ui/icons";

import { cn } from "@/lib/utils";

type LoaderProps = {
  children?: React.ReactNode;
  className?: string;
};

export default function Loader({ children, className }: LoaderProps) {
  return (
    <div className={cn("flex w-full items-center justify-center pt-8", className)}>
      {children ?? <Loader2 className="animate-spin" />}
    </div>
  );
}
