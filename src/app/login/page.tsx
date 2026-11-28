import { redirect } from "next/navigation";
import { z } from "zod";
import { auth, signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const emailSchema = z.object({
  email: z.string().trim().email().max(254),
});

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const session = await auth();
  if (session?.user) {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const googleEnabled = Boolean(
    process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
  );
  const resendEnabled = Boolean(
    process.env.AUTH_RESEND_KEY && process.env.EMAIL_FROM
  );

  async function signInGoogle() {
    "use server";
    await signIn("google", { redirectTo: "/dashboard" });
  }

  async function signInEmail(formData: FormData) {
    "use server";
    const parsed = emailSchema.safeParse({
      email: formData.get("email"),
    });
    if (!parsed.success) {
      redirect("/login?error=invalid_email");
    }
    await signIn("resend", {
      email: parsed.data.email,
      redirectTo: "/dashboard",
    });
    redirect("/login?sent=1");
  }

  return (
    <div className="mx-auto flex max-w-sm flex-col justify-center py-16">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Sign in to Followlens</CardTitle>
          <CardDescription>
            Use Google or an email magic link. No passwords are stored.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {params.sent === "1" && (
            <p className="rounded-md bg-indigo-50 px-3 py-2 text-xs text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
              Check your inbox for your sign-in magic link.
            </p>
          )}

          {params.error && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
              Sign-in failed. Please try again.
            </p>
          )}

          {googleEnabled ? (
            <form action={signInGoogle}>
              <Button type="submit" className="w-full">
                Continue with Google
              </Button>
            </form>
          ) : (
            <Button disabled className="w-full" variant="outline">
              Google OAuth not configured
            </Button>
          )}

          <div className="relative flex items-center py-1">
            <div className="grow border-t border-zinc-200 dark:border-zinc-800" />
            <span className="mx-3 text-xs text-zinc-400">or</span>
            <div className="grow border-t border-zinc-200 dark:border-zinc-800" />
          </div>

          <form action={signInEmail} className="space-y-3">
            <Input
              name="email"
              type="email"
              required
              placeholder="you@example.com"
              aria-label="Email address"
              disabled={!resendEnabled}
            />
            <Button
              type="submit"
              variant="secondary"
              className="w-full"
              disabled={!resendEnabled}
            >
              {resendEnabled
                ? "Send magic link"
                : "Email magic link not configured"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
