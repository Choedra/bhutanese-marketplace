"use client";

import { Field, cn } from "@/src/ui";

export type PricingType = "PAID" | "FREE";

/** Paid or free, and the price when paid. */
export function PricingFields({
  pricingType,
  onPricingType,
  rate,
  onRate,
  error,
}: {
  pricingType: PricingType;
  onPricingType: (value: PricingType) => void;
  rate: string;
  onRate: (value: string) => void;
  error?: string;
}) {
  const options: { value: PricingType; title: string; hint: string }[] = [
    { value: "PAID", title: "Paid", hint: "Customers pay you" },
    { value: "FREE", title: "Free", hint: "No charge" },
  ];

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">Price</legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex min-h-14 cursor-pointer flex-col justify-center rounded-xl border px-3.5 transition-colors",
              pricingType === option.value ? "border-ink bg-white ring-1 ring-ink" : "border-line-strong bg-white hover:bg-wash",
            )}
          >
            <input
              type="radio"
              name="pricingType"
              value={option.value}
              checked={pricingType === option.value}
              onChange={() => onPricingType(option.value)}
              className="sr-only"
            />
            <span className="text-sm font-semibold">{option.title}</span>
            <span className="text-xs text-muted">{option.hint}</span>
          </label>
        ))}
      </div>
      {pricingType === "PAID" && (
        <Field
          label="Price in AUD"
          inputMode="decimal"
          value={rate}
          onChange={(event) => onRate(event.target.value.replace(/[^\d.]/g, ""))}
          placeholder="35.00"
          hint="What you charge, for example per hour or per meal. Explain in the description."
          error={error}
        />
      )}
    </fieldset>
  );
}
