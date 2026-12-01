import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import { SiteHeader } from "@/components/SiteHeader";
import { AdminLoginForm } from "@/components/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const authed = await isAdminAuthenticated();
  if (authed) {
    redirect("/admin");
  }

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 pt-12 sm:px-6 sm:pt-16">
        <AdminLoginForm />
      </main>
    </div>
  );
}
