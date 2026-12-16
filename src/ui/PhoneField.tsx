"use client";

import { Check, ChevronsUpDown, Search } from "lucide-react";
import { Popover } from "radix-ui";
import { forwardRef, useId, useMemo, useRef, useState, type ComponentProps } from "react";
import PhoneInput, { getCountryCallingCode, type Country, type Value } from "react-phone-number-input";
import flags from "react-phone-number-input/flags";
import { cn } from "./cn";

/*
 * Mobile number with a country picker. Based on the shadcn Phone Input by Omer Alpi
 * (shadcn.io/template/omeralpi-shadcn-phone-input), built on react-phone-number-input and
 * restyled with this site's tokens. The value is E.164, e.g. "+97517123456", or "" when empty.
 */

type PhoneFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  /** Country picked before the person chooses one. */
  defaultCountry?: Country;
  placeholder?: string;
};

export function PhoneField({ label, value, onChange, hint, error, defaultCountry = "AU", placeholder }: PhoneFieldProps) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <PhoneInput
        id={id}
        className="flex"
        international={false}
        defaultCountry={defaultCountry}
        countrySelectComponent={CountrySelect}
        inputComponent={NumberInput}
        smartCaret={false}
        placeholder={placeholder}
        autoComplete="tel"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        data-error={error ? "true" : undefined}
        value={(value || undefined) as Value | undefined}
        onChange={(next) => onChange(next ?? "")}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** The number box: the site's input style, joined to the country button on its left. */
const NumberInput = forwardRef<HTMLInputElement, ComponentProps<"input"> & { "data-error"?: string }>(
  function NumberInput({ className, "data-error": dataError, ...props }, ref) {
    return (
      <input
        ref={ref}
        type="tel"
        inputMode="tel"
        className={cn(
          "h-12 min-w-0 flex-1 rounded-r-xl border border-l-0 bg-white px-3.5 text-base outline-none transition-colors placeholder:text-faint focus:border-ink disabled:opacity-60 sm:text-sm",
          dataError ? "border-danger" : "border-line-strong",
          className,
        )}
        {...props}
      />
    );
  },
);

type CountryOption = { label: string; value: Country | undefined };

function CountrySelect({
  disabled,
  value: selected,
  options,
  onChange,
}: {
  disabled?: boolean;
  value: Country;
  options: CountryOption[];
  onChange: (country: Country) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  // Drop the "International" entry: every number belongs to a country here.
  const countries = useMemo(
    () => options.filter((o): o is { label: string; value: Country } => Boolean(o.value)),
    [options],
  );
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, "");
    if (!q) return countries;
    return countries.filter(
      (c) => c.label.toLowerCase().includes(q) || getCountryCallingCode(c.value).startsWith(q),
    );
  }, [countries, query]);

  const selectedName = countries.find((c) => c.value === selected)?.label ?? "Country";

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <Popover.Trigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={`Country: ${selectedName}. Change country`}
          className="flex h-12 shrink-0 items-center gap-1.5 rounded-l-xl border border-line-strong bg-white px-3 outline-none transition-colors hover:bg-wash focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/10 disabled:opacity-50"
        >
          <Flag country={selected} name={selectedName} />
          <span className="text-sm text-muted">+{getCountryCallingCode(selected)}</span>
          <ChevronsUpDown className="h-4 w-4 text-faint" aria-hidden="true" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            searchRef.current?.focus();
          }}
          // Above sheets and dialogs (z-50), like the site's Select.
          className="z-[70] w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-white text-ink shadow-lg [animation:select-in_120ms_ease-out]"
        >
          <div className="flex items-center gap-2 border-b border-line px-3">
            <Search className="h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
            <input
              ref={searchRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search country or code"
              aria-label="Search country or code"
              className="h-11 w-full bg-transparent text-base outline-none placeholder:text-faint sm:text-sm"
            />
          </div>
          <ul role="listbox" aria-label="Countries" className="max-h-72 overflow-y-auto overscroll-contain p-1">
            {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">No country found.</li>}
            {shown.map((country) => (
              <li key={country.value} role="option" aria-selected={country.value === selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(country.value);
                    setOpen(false);
                    setQuery("");
                  }}
                  className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm outline-none hover:bg-wash focus-visible:bg-wash"
                >
                  <Flag country={country.value} name={country.label} />
                  <span className="flex-1 truncate">{country.label}</span>
                  <span className="text-muted">+{getCountryCallingCode(country.value)}</span>
                  <Check
                    className={cn("h-4 w-4 shrink-0", country.value === selected ? "opacity-100" : "opacity-0")}
                    aria-hidden="true"
                  />
                </button>
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Flag({ country, name }: { country: Country; name: string }) {
  const Svg = flags[country];
  return (
    <span className="flex h-4 w-6 shrink-0 overflow-hidden rounded-sm bg-wash [&_svg]:h-full [&_svg]:w-full" aria-hidden="true">
      {Svg && <Svg title={name} />}
    </span>
  );
}
