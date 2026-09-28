import * as React from "react";
import { cn } from "@/lib/utils";
export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) { return <textarea data-slot="textarea" className={cn("flex min-h-24 w-full rounded-md border border-[#e1d6ca] bg-white px-3 py-2 text-sm text-[#2c1b12] shadow-sm outline-none placeholder:text-[#9b8c7e] focus-visible:border-[#bd9560] focus-visible:ring-2 focus-visible:ring-[#bd9560]/25", className)} {...props} />; }
