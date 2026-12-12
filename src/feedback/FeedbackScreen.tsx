"use client";

import { ImagePlus, X } from "lucide-react";
import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { imageProblem, prepareImage } from "@/src/post/imageUtils";
import { RequireAuth } from "@/src/session/RequireAuth";
import { useSession } from "@/src/session/useSession";
import { Alert, Button, Chip, ChipRow } from "@/src/ui";
import { sendFeedback, type FeedbackType } from "./api";

const TYPES: Array<{ value: FeedbackType; label: string }> = [
  { value: "BUG", label: "Something is broken" },
  { value: "SUGGESTION", label: "Idea" },
  { value: "OTHER", label: "Other" },
];

export function FeedbackScreen() {
  return (
    <RequireAuth>
      <Feedback />
    </RequireAuth>
  );
}

function Feedback() {
  const { user } = useSession();
  const [type, setType] = useState<FeedbackType>("BUG");
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [thanks, setThanks] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const send = useMutation({
    mutationFn: () =>
      sendFeedback(
        { type, perspective: user?.accessType === "BUYER" ? "BROWSING_USER" : "LISTER", message: message.trim(), anonymous },
        screenshot ?? undefined,
      ),
    onSuccess: (data) => {
      setThanks(data.message || "Thank you! We read every message.");
      setMessage("");
      setScreenshot(null);
    },
  });

  async function pick(file: File | undefined) {
    if (!file) return;
    const problem = imageProblem(file);
    if (problem) return setFileError(problem);
    setFileError("");
    setScreenshot(await prepareImage(file));
  }

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Send feedback</h1>
        <p className="mt-1 text-sm text-muted">Tell us what is not working or what would make this better.</p>
      </div>

      {thanks && <Alert tone="success">{thanks}</Alert>}

      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          setThanks("");
          if (message.trim()) send.mutate();
        }}
      >
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">What is it about?</legend>
          <ChipRow label="Feedback type">
            {TYPES.map((item) => (
              <Chip key={item.value} selected={type === item.value} onClick={() => setType(item.value)}>
                {item.label}
              </Chip>
            ))}
          </ChipRow>
        </fieldset>

        <div>
          <label htmlFor="feedback-message" className="mb-1.5 flex justify-between text-sm font-medium">
            Your message <span className="font-normal text-faint">{message.length}/5000</span>
          </label>
          <textarea
            id="feedback-message"
            value={message}
            onChange={(event) => setMessage(event.target.value.slice(0, 5000))}
            rows={6}
            required
            className="w-full resize-none rounded-xl border border-line-strong bg-white px-3.5 py-3 text-base outline-none focus:border-ink sm:text-sm"
          />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">
            Screenshot <span className="font-normal text-faint">(optional)</span>
          </p>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={(event) => void pick(event.target.files?.[0])} />
          {screenshot ? (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-wash px-3 py-2 text-sm">
              <span className="truncate">{screenshot.name}</span>
              <button type="button" aria-label="Remove screenshot" onClick={() => setScreenshot(null)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <Button type="button" variant="secondary" onClick={() => fileInput.current?.click()}>
              <ImagePlus className="h-4 w-4" aria-hidden="true" /> Add a screenshot
            </Button>
          )}
          {fileError && <p className="text-xs text-danger">{fileError}</p>}
        </div>

        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} className="mt-0.5 h-5 w-5 accent-ink" />
          <span>
            Send anonymously
            <span className="block text-muted">We will not see your name, so we cannot reply to you.</span>
          </span>
        </label>

        {send.isError && <Alert tone="error">{send.error.message}</Alert>}
        <Button type="submit" block size="lg" disabled={!message.trim() || send.isPending}>
          {send.isPending ? "Sending" : "Send feedback"}
        </Button>
      </form>
    </div>
  );
}
