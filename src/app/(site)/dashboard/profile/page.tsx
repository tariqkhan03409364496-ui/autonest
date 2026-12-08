import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { ProfileForm } from "@/components/profile/profile-form";
import { Container } from "@/components/ui/container";
import { getCurrentUser } from "@/lib/auth/session";
import { getCities } from "@/lib/data/catalog";
import { storageUrl } from "@/lib/format";
import { formatPkMobile } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My profile", robots: { index: false } };

async function Profile() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/profile");
  const supabase = await createClient();
  const [cities, { data: profile }, { data: contact }] = await Promise.all([
    getCities(),
    supabase.from("profiles").select("full_name, city_id, bio, avatar_url").eq("id", user.id).maybeSingle(),
    supabase.from("seller_contacts").select("phone, whatsapp").eq("seller_id", user.id).maybeSingle(),
  ]);
  return (
    <ProfileForm
      userId={user.id}
      email={user.email}
      isSeller={user.role !== "buyer"}
      cities={cities}
      values={{
        fullName: profile?.full_name ?? "",
        cityId: profile?.city_id ? String(profile.city_id) : "",
        bio: profile?.bio ?? "",
        avatarUrl: profile?.avatar_url ? storageUrl("avatars", profile.avatar_url) : null,
        phone: contact?.phone ? formatPkMobile(contact.phone) : "",
        whatsapp: contact?.whatsapp ? formatPkMobile(contact.whatsapp) : "",
      }}
    />
  );
}

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="My profile" breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "Profile" }]} />
      <div className="bg-surface">
        <Container size="3xl" className="py-10 sm:py-12">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
            <Profile />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
