"use client";
import { useEffect } from "react";
import { useI18n } from "@/lib/i18n/client";
import { Button, ButtonLink } from "@/components/ui/Button";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { d, href } = useI18n();
  useEffect(() => console.error(error), [error]);
  return (
    <section className="container-x flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <p className="t-eyebrow text-clay">Error{error.digest ? ` · ${error.digest}` : ""}</p>
      <h1 className="t-heading mt-4 text-[clamp(2rem,4vw,3rem)]">{d.errors.genericTitle}</h1>
      <p className="mt-4 max-w-md text-ink-soft">{d.errors.genericText}</p>
      <div className="mt-9 flex gap-3">
        <Button onClick={reset}>{d.errors.retry}</Button>
        <ButtonLink href={href("/")} variant="outline">{d.errors.home}</ButtonLink>
      </div>
    </section>
  );
}
