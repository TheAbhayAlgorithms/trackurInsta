import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { isEncryptionConfigured } from "@/lib/security/crypto";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  return <DashboardClient syncConfigured={isEncryptionConfigured()} />;
}
