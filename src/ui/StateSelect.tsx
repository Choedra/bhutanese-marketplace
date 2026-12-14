"use client";
import { useId } from "react";
import { LISTING_STATES } from "@/src/features/listing/constants/categories";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./Select";
export function StateSelect({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        State or territory
      </label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? id + "-error" : undefined}
        >
          <SelectValue placeholder="Choose your state or territory" />
        </SelectTrigger>
        <SelectContent>
          {LISTING_STATES.map((state) => (
            <SelectItem key={state.code} value={state.code}>
              {state.name} ({state.code})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && (
        <p id={id + "-error"} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
