"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/src/ui";

/** Search field that sends people to /search. Used on the home screen. */
export function SearchBar({ initialQuery = "" }: { initialQuery?: string }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  function submit(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  }

  return (
    <form onSubmit={submit} role="search" className="flex gap-2">
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">Search listings</span>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search food, rooms, tutoring, rides"
          className="h-12 w-full rounded-xl border border-line-strong bg-white pl-10 pr-3 text-base outline-none transition-colors placeholder:text-faint focus:border-ink sm:text-sm"
        />
      </label>
      <Button type="submit" size="lg" className="hidden sm:inline-flex">
        Search
      </Button>
    </form>
  );
}
