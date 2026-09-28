import * as React from "react";
import { cn } from "@/lib/utils";
export function Select({ className, ...props }: React.ComponentProps<"select">) { return <select data-slot="select" className={cn("flex h-10 w-full rounded-md border border-[#e1d6ca] bg-white px-3 py-2 text-sm text-[#2c1b12] shadow-sm outline-none focus-visible:border-[#bd9560] focus-visible:ring-2 focus-visible:ring-[#bd9560]/25", className)} {...props} />; }
