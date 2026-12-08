import { cn } from "./cn";

/** Progress for multi-step flows such as posting a listing. */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-faint">
        Step {current + 1} of {steps.length}
      </p>
      <p className="mt-0.5 text-xl font-semibold tracking-tight">{steps[current]}</p>
      <div
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={steps.length}
        aria-valuenow={current + 1}
        aria-label="Progress"
        className="mt-3 flex gap-1.5"
      >
        {steps.map((step, index) => (
          <span key={step} className={cn("h-1.5 flex-1 rounded-full", index <= current ? "bg-ink" : "bg-wash")} />
        ))}
      </div>
    </div>
  );
}
