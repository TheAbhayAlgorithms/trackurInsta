import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { auth, signIn } from "@/auth";
import { Button } from "@/components/ui/button";

export default async function LandingPage() {
  const session = await auth();
  const googleEnabled = Boolean(
    process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
  );

  async function continueWithGoogle() {
    "use server";
    await signIn("google", { redirectTo: "/dashboard" });
  }

  return (
    <section className="mx-auto flex max-w-2xl flex-col items-start justify-center py-20 sm:py-28">
      <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
        <ShieldCheck className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
        Official JSON export only &bull; Zero Instagram credentials
      </div>

      <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
        Understand your Instagram followers without sharing your password.
      </h1>

      <p className="mt-4 text-base text-zinc-600 dark:text-zinc-400">
        Drop your official Instagram data export to see non-followers, fans, and
        snapshot diffs—processed privately in your browser.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        {session?.user ? (
          <Button asChild size="lg">
            <Link href="/dashboard">
              Open Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        ) : googleEnabled ? (
          <form action={continueWithGoogle}>
            <Button type="submit" size="lg">
              Continue with Google
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        ) : (
          <Button asChild size="lg">
            <Link href="/login">
              Continue with Google
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        )}

        {!session?.user && (
          <Button asChild variant="outline" size="lg">
            <Link href="/login">Sign in with email</Link>
          </Button>
        )}
      </div>
    </section>
  );
}
