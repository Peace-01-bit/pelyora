import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
const buttonVariants = cva("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bd9560] disabled:pointer-events-none disabled:opacity-50", { variants: { variant: { default: "bg-[#2c1b12] text-white hover:bg-[#68442f]", outline: "border border-[#d8c8b5] bg-transparent text-[#2c1b12] hover:bg-[#f1eade]", ghost: "text-[#493426] hover:bg-[#f1eade]", destructive: "bg-red-700 text-white hover:bg-red-800" }, size: { default: "h-10 px-4 py-2", sm: "h-9 rounded-md px-3", lg: "h-11 rounded-md px-6", icon: "size-10" } }, defaultVariants: { variant: "default", size: "default" } });
export type ButtonProps = React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean };
export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) { const Component = asChild ? Slot : "button"; return <Component data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />; }
