"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-gradient-to-br from-[#0ea5b7] to-[#6366f1] text-white shadow-[0_8px_24px_-6px_rgba(99,102,241,.5)] hover:brightness-110 hover:-translate-y-px hover:shadow-[0_12px_30px_-6px_rgba(99,102,241,.55)]",
  secondary:
    "bg-surface2 text-ink border border-line hover:border-line-strong hover:-translate-y-px",
  outline:
    "bg-transparent text-ink border border-line-strong hover:bg-surface2 hover:-translate-y-px",
  ghost: "bg-transparent text-muted hover:text-ink hover:bg-surface2",
  danger:
    "bg-danger/10 text-danger border border-danger/30 hover:bg-danger/20",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] rounded-[10px] gap-1.5",
  md: "h-10 px-4 text-sm rounded-xl gap-2",
  lg: "h-11 px-5 text-[15px] rounded-xl gap-2",
  icon: "h-9 w-9 rounded-[10px]",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button({ className, variant = "secondary", size = "md", ...props }, ref) {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center font-semibold tracking-[0.01em] select-none",
          "transition-all duration-200 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
