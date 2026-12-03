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
import { getDict, getLocale } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/format";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).acct.title, robots: { index: false } };
}

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ password?: string; email?: string }> }) {
  const user = await requireRole("any", "/account");
  const [t, locale] = await Promise.all([getDict(), getLocale()]);
  const c = t.acct;
  if (user === "demo") {
    return (
      <div className="container max-w-3xl py-8">
        <h1 className="text-3xl font-bold">{c.title}</h1>
        <p className="mt-6 border-s-4 border-warn ps-4">{t.auth.accountsOff}</p>
      </div>
    );
  }
  const [sp, data, areas] = await Promise.all([searchParams, loadAccount(user), repo.listAreas()]);
  const { profile } = data;

  return (
    <div className="container max-w-3xl space-y-10 py-8">
      {sp.password === "changed" && <p role="status" className="border-s-4 border-success bg-success-soft p-3">{c.pwChanged}</p>}
      {sp.email === "changed" && <p role="status" className="border-s-4 border-success bg-success-soft p-3">{c.emailChanged}</p>}
      <header className="flex items-center gap-4">
        <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground">
          {initials(profile.displayName, user.email)}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold md:text-3xl">{profile.displayName || c.title}</h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="truncate">{user.email}</span>
            {user.emailVerified ? (
              <span className="inline-flex items-center gap-1 text-success"><CircleCheck className="size-4" aria-hidden />{c.emailConfirmed}</span>
            ) : (
              <span className="inline-flex items-center gap-1 text-warn"><CircleAlert className="size-4" aria-hidden />{c.emailNotConfirmed}</span>
            )}
            <span>{c.role[user.role] ?? user.role}</span>
            {profile.createdAt && <span>{fmt(c.memberSince, { date: formatDate(profile.createdAt, locale) })}</span>}
          </p>
        </div>
      </header>

      <section aria-labelledby="profile-h" className="space-y-4">
        <h2 id="profile-h" className="text-xl font-semibold">{c.profile}</h2>
        <ProfileForm
          initial={{ displayName: profile.displayName ?? "", homeAreaId: profile.homeAreaId ?? "", preferredLocale: profile.preferredLocale ?? "" }}
          areas={areas.map((a) => ({ id: a.id, name: a.name }))}
        />
      </section>

      <section aria-labelledby="activity-h" className="space-y-2 border-t pt-8">
        <h2 id="activity-h" className="text-xl font-semibold">{c.activity}</h2>
        <Activity t={t} locale={locale} data={data} showClaims={user.role === "owner" || user.role === "admin" || data.claims.length > 0} />
      </section>

      <section aria-labelledby="security-h" className="space-y-6 border-t pt-8">
        <h2 id="security-h" className="text-xl font-semibold">{c.security}</h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{c.changePassword}</h3>
          <p className="text-sm text-muted-foreground">{c.changePasswordLead}</p>
          <NewPasswordForm done="/account?password=changed" />
        </div>
        <div className="space-y-3">
          <h3 className="font-semibold">{c.changeEmail}</h3>
          <ChangeEmailForm current={user.email} />
        </div>
        <div className="space-y-3">
          <h3 className="font-semibold">{c.signOutAll}</h3>
          <p className="text-sm text-muted-foreground">{c.signOutAllLead}</p>
          <form action="/auth/signout" method="post">
            <input type="hidden" name="scope" value="global" />
            <Button type="submit" variant="outline">{c.signOutAllBtn}</Button>
          </form>
        </div>
      </section>

      <section aria-labelledby="danger-h" className="space-y-3 rounded-lg border border-danger/40 p-4">
        <h2 id="danger-h" className="text-xl font-semibold text-danger">{c.deleteTitle}</h2>
        <p className="text-sm text-muted-foreground">{c.deleteLead}</p>
        <DeleteAccount />
      </section>
    </div>
  );
}
