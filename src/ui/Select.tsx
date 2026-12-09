"use client";

import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "./cn";

/*
 * shadcn/ui Select (built on Radix), restyled with this site's tokens. Use these in place of a
 * native <select>: <Select value onValueChange><SelectTrigger><SelectValue /></SelectTrigger>
 * <SelectContent><SelectItem value="…">…</SelectItem></SelectContent></Select>.
 * Radix does not allow an empty-string item value, so "no choice" is a placeholder instead.
 */

export const Select = SelectPrimitive.Root;
export const SelectGroup = SelectPrimitive.Group;
export const SelectValue = SelectPrimitive.Value;

export function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: ComponentProps<typeof SelectPrimitive.Trigger> & { size?: "default" | "sm" }) {
  return (
    <SelectPrimitive.Trigger
      data-size={size}
      className={cn(
        "flex items-center justify-between gap-2 whitespace-nowrap border border-line-strong bg-white text-left outline-none transition-colors",
        "hover:border-faint focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/10",
        "data-[placeholder]:text-faint disabled:cursor-not-allowed disabled:opacity-50",
        "aria-[invalid=true]:border-danger [&>span]:min-w-0 [&>span]:truncate",
        size === "default"
          ? "h-12 w-full rounded-xl px-3.5 text-base sm:text-sm"
          : "h-10 w-auto shrink-0 rounded-xl px-3.5 text-sm font-medium",
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export function SelectContent({
  className,
  children,
  position = "popper",
  align = "start",
  ...props
}: ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        position={position}
        align={align}
        sideOffset={6}
        className={cn(
          // Above sheets and dialogs (z-50).
          "relative z-[70] max-h-[min(20rem,var(--radix-select-content-available-height))] min-w-[8rem] overflow-hidden rounded-xl border border-line bg-white text-ink shadow-lg",
          "origin-[var(--radix-select-content-transform-origin)] [animation:select-in_120ms_ease-out]",
          className,
        )}
        {...props}
      >
        <SelectPrimitive.ScrollUpButton className="flex h-7 items-center justify-center text-muted">
          <ChevronUp className="h-4 w-4" aria-hidden="true" />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport
          className={cn("p-1", position === "popper" && "w-full min-w-[var(--radix-select-trigger-width)] scroll-my-1")}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton className="flex h-7 items-center justify-center text-muted">
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

export function SelectItem({ className, children, ...props }: ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      className={cn(
        "relative flex min-h-10 w-full cursor-default select-none items-center rounded-lg py-2 pl-3 pr-9 text-sm outline-none",
        "data-[highlighted]:bg-wash data-[state=checked]:font-medium data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        className,
      )}
      {...props}
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <span className="absolute right-3 flex h-4 w-4 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <Check className="h-4 w-4" aria-hidden="true" />
        </SelectPrimitive.ItemIndicator>
      </span>
    </SelectPrimitive.Item>
  );
}
