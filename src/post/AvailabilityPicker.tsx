"use client";

import { AVAILABILITY_DAYS, type AvailabilityDay } from "@/src/features/listing/utils/availability";
import { cn } from "@/src/ui";

const PRESETS: { label: string; days: AvailabilityDay[] }[] = [
  { label: "Weekdays", days: AVAILABILITY_DAYS.slice(0, 5) },
  { label: "Weekends", days: AVAILABILITY_DAYS.slice(5) },
  { label: "Every day", days: [...AVAILABILITY_DAYS] },
];

/** Seven day toggles plus quick presets. */
export function AvailabilityPicker({
  value,
  onChange,
  error,
}: {
  value: AvailabilityDay[];
  onChange: (days: AvailabilityDay[]) => void;
  error?: string;
}) {
  const toggle = (day: AvailabilityDay) =>
    onChange(AVAILABILITY_DAYS.filter((d) => (d === day ? !value.includes(d) : value.includes(d))));

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">Days you are available</legend>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onChange(preset.days)}
            className="min-h-9 rounded-lg border border-line px-3 text-xs font-medium hover:bg-wash"
          >
            {preset.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {AVAILABILITY_DAYS.map((day) => {
          const selected = value.includes(day);
          return (
            <button
              key={day}
              type="button"
              aria-pressed={selected}
              aria-label={day[0] + day.slice(1).toLowerCase()}
              onClick={() => toggle(day)}
              className={cn(
                "h-11 rounded-lg border text-sm font-medium transition-colors",
                selected ? "border-ink bg-ink text-white" : "border-line-strong bg-white hover:bg-wash",
              )}
            >
              {day.slice(0, 3)[0] + day.slice(1, 3).toLowerCase()}
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
