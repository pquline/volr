import * as React from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Styled native <select>. Native selects keep the OS picker on mobile,
 * which is the best UX for long station lists.
 */
const NativeSelect = React.forwardRef<
  HTMLSelectElement,
  React.ComponentProps<"select">
>(({ className, children, ...props }, ref) => (
  <div className="relative">
    <select
      ref={ref}
      className={cn(
        "h-11 md:h-10 w-full min-w-[110px] cursor-pointer appearance-none rounded-md border border-foreground/10 dark:border-foreground/20 bg-white dark:bg-background pl-3 pr-9 py-2 text-base md:text-sm ring-offset-background transition-colors",
        "hover:border-foreground/20 dark:hover:border-foreground/30",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </select>
    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
  </div>
));
NativeSelect.displayName = "NativeSelect";

export { NativeSelect };
