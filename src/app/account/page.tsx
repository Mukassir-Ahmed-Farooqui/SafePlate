import type { Metadata } from "next";
import { CircleCheck, CircleAlert } from "lucide-react";
import { requireRole } from "@/lib/auth/guard";
import { repo } from "@/lib/data";
import { loadAccount } from "@/lib/account/load";
import { initials } from "@/lib/account/initials";
import { formatDate } from "@/lib/utils";
import { ProfileForm } from "./profile-form";
import { ChangeEmailForm } from "./security-forms";
import { DeleteAccount } from "./delete-account";
import { Activity } from "./activity";
import { NewPasswordForm } from "@/components/forms/new-password-form";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ password?: string; email?: string }> }) {
  const user = await requireRole("any", "/account");
  if (user === "demo") {
    return (
      <div className="container max-w-3xl py-8">
        <h1 className="text-3xl font-bold">Your account</h1>
        <p className="mt-6 border-l-4 border-warn pl-4">Accounts are off in demo mode. Connect Supabase to enable them.</p>
      </div>
    );
  }
  const [sp, data, areas] = await Promise.all([searchParams, loadAccount(user), repo.listAreas()]);
  const { profile } = data;

  return (
    <div className="container max-w-3xl space-y-10 py-8">
      {sp.password === "changed" && <p role="status" className="border-l-4 border-success bg-success-soft p-3">Your password was changed.</p>}
      {sp.email === "changed" && <p role="status" className="border-l-4 border-success bg-success-soft p-3">Your email address change is confirmed.</p>}
      <header className="flex items-center gap-4">
        <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground">
          {initials(profile.displayName, user.email)}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold md:text-3xl">{profile.displayName || "Your account"}</h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="truncate">{user.email}</span>
            {user.emailVerified ? (
              <span className="inline-flex items-center gap-1 text-success"><CircleCheck className="size-4" aria-hidden />Email confirmed</span>
            ) : (
              <span className="inline-flex items-center gap-1 text-warn"><CircleAlert className="size-4" aria-hidden />Email not confirmed</span>
            )}
            <span className="capitalize">{user.role}</span>
            {profile.createdAt && <span>Member since {formatDate(profile.createdAt)}</span>}
          </p>
        </div>
      </header>

      <section aria-labelledby="profile-h" className="space-y-4">
        <h2 id="profile-h" className="text-xl font-semibold">Profile</h2>
        <ProfileForm
          initial={{ displayName: profile.displayName ?? "", homeAreaId: profile.homeAreaId ?? "", preferredLocale: profile.preferredLocale ?? "" }}
          areas={areas.map((a) => ({ id: a.id, name: a.name }))}
        />
      </section>

      <section aria-labelledby="activity-h" className="space-y-2 border-t pt-8">
        <h2 id="activity-h" className="text-xl font-semibold">My activity</h2>
        <Activity data={data} showClaims={user.role === "owner" || user.role === "admin" || data.claims.length > 0} />
      </section>

      <section aria-labelledby="security-h" className="space-y-6 border-t pt-8">
        <h2 id="security-h" className="text-xl font-semibold">Sign-in and security</h2>
        <div className="space-y-3">
          <h3 className="font-semibold">Change password</h3>
          <p className="text-sm text-muted-foreground">Signed up with an email link? Set a password here to sign in either way.</p>
          <NewPasswordForm done="/account?password=changed" />
        </div>
        <div className="space-y-3">
          <h3 className="font-semibold">Change email</h3>
          <ChangeEmailForm current={user.email} />
        </div>
        <div className="space-y-3">
          <h3 className="font-semibold">Sign out everywhere</h3>
          <p className="text-sm text-muted-foreground">Ends every session on every device, including this one.</p>
          <form action="/auth/signout" method="post">
            <input type="hidden" name="scope" value="global" />
            <Button type="submit" variant="outline">Sign out on all devices</Button>
          </form>
        </div>
      </section>

      <section aria-labelledby="danger-h" className="space-y-3 rounded-lg border border-danger/40 p-4">
        <h2 id="danger-h" className="text-xl font-semibold text-danger">Delete account</h2>
        <p className="text-sm text-muted-foreground">Removes your profile, follows and alert links, and closes the account.</p>
        <DeleteAccount />
      </section>
    </div>
  );
}
