import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg px-5 py-16">
      <div className="grove-strip mb-8" aria-hidden="true" />
      <p className="text-sm font-bold text-brand">404</p>
      <h1 className="mt-2 text-4xl font-extrabold">That page isn&rsquo;t here.</h1>
      <p className="mt-3 text-muted-foreground">It may have been deleted, or the link is wrong.</p>
      <Button asChild className="mt-6">
        <Link href="/today">Go to Today</Link>
      </Button>
    </main>
  );
}
