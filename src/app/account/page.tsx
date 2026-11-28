import { redirect } from "next/navigation";
import { auth } from "@/auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DeleteAccountCard } from "@/components/account/delete-account-card";

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Account &amp; Privacy
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Manage your Followlens session and stored data.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Signed-in profile</CardTitle>
          <CardDescription>
            Authenticated via Auth.js with httpOnly session cookies.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-500 dark:text-zinc-400">Name</span>
            <span className="font-medium">{session.user.name ?? "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500 dark:text-zinc-400">Email</span>
            <span className="font-medium">{session.user.email ?? "—"}</span>
          </div>
        </CardContent>
      </Card>

      <DeleteAccountCard />
    </div>
  );
}
