"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-lg px-5 py-16">
      <div className="grove-strip mb-8" aria-hidden="true" />
      <h1 className="text-4xl font-extrabold">Something went wrong loading this page.</h1>
      <p className="mt-3 text-muted-foreground">Try loading the page again.</p>
      <Button onClick={reset} className="mt-6">
        Try again
      </Button>
    </main>
  );
}
