import type { Metadata } from "next";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { requireAccountUser } from "@/lib/auth/session";
import { defaultAddress } from "@/lib/account";
import { AddressForm, DeleteAccountForm, PasswordForm, ProfileForm } from "@/components/account/forms";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/profile">): Promise<Metadata> {
  const { d } = getI18n(await resolveLocale(params));
  return { title: d.account.profile, robots: { index: false } };
}

export default async function ProfilePage({ params }: PageProps<"/[locale]/account/profile">) {
  const user = await requireAccountUser(await resolveLocale(params), "/account/profile");
  const a = await defaultAddress(user.id);
  return (
    <div className="space-y-6">
      <ProfileForm user={{ name: user.name, email: user.email, phone: user.phone, verified: !!user.emailVerifiedAt }} />
      <AddressForm name={user.name} address={a && { fullName: a.fullName, line1: a.line1, line2: a.line2, postalCode: a.postalCode, city: a.city, country: a.country, phone: a.phone }} />
      <PasswordForm />
      {/* Team accounts are managed in the admin; deleting one here could lock the store out. */}
      {user.role === "customer" && <DeleteAccountForm />}
    </div>
  );
}
