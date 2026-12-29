"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/shared/spinner";

/** Writes ?from= and ?to= (church-local dates) so the list is filtered on the server. */
export function DateRangeFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  function set(key: "from" | "to", value: string) {
    const sp = new URLSearchParams(searchParams.toString());
    if (value) sp.set(key, value);
    else sp.delete(key);
    sp.delete("page");
    startTransition(() => router.replace(`${pathname}?${sp.toString()}`));
  }

  return (
    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
      {(["from", "to"] as const).map((key) => {
        const value = searchParams.get(key) ?? "";
        return (
          <label key={key} className="flex min-w-0 flex-col gap-1 text-sm text-muted-foreground sm:flex-row sm:items-center sm:gap-2">
            {key === "from" ? "From" : "To"}
            <Input
              // Remount when the address changes, e.g. after "Clear filters".
              key={value}
              type="date"
              defaultValue={value}
              onChange={(e) => {
                // Typing a year passes through values such as 0002; wait for a real one.
                if (e.target.value === "" || e.target.value >= "2000-01-01") set(key, e.target.value);
              }}
              className="w-full sm:w-40"
              aria-label={key === "from" ? "Services from date" : "Services to date"}
            />
          </label>
        );
      })}
      {pending && <Spinner className="text-brand" label="Filtering" />}
    </div>
  );
}
