import Link from "next/link";
import { Button, ButtonLink } from "@/components/ui/button";
import { ChatIcon, LockIcon, PhoneIcon } from "@/components/ui/icons";
import { startChat, unlockContact } from "@/lib/contact/actions";
import { getContactState } from "@/lib/contact/state";
import { formatPkMobile } from "@/lib/phone";

/** The dark "Contact the seller" box on an ad. Phone numbers come only from the database's checks. */
export async function ContactBox({ carId, sellerId, href, notice }: { carId: string; sellerId: string; href: string; notice?: string }) {
  const state = await getContactState(carId, sellerId);
  const packagesHref = `/packages?car=${carId}`;
  const hidden = (
    <>
      <input type="hidden" name="carId" value={carId} />
      <input type="hidden" name="back" value={href} />
    </>
  );

  return (
    <div id="contact" className="scroll-mt-24 rounded-2xl bg-navy-900 p-6 text-white">
      <p className="flex items-center gap-2 font-semibold">
        <LockIcon width={20} height={20} className="text-accent-400" /> Contact the seller
      </p>
      {notice === "error" && <p className="mt-3 rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-200">That did not work. Please try again.</p>}

      {state.kind === "owner" && (
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          This is your ad. Buyers who unlock your number appear in{" "}
          <Link href="/dashboard/enquiries" className="font-semibold text-accent-400 hover:underline">
            Enquiries
          </Link>
          .
        </p>
      )}

      {state.kind === "unlocked" && (
        <div className="mt-4 space-y-3">
          <a href={`tel:${state.phone}`} className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 hover:bg-white/15">
            <PhoneIcon width={20} height={20} className="text-accent-400" />
            <span>
              <span className="block text-xs text-slate-400">Mobile</span>
              <span className="text-lg font-bold tracking-wide">{formatPkMobile(state.phone)}</span>
            </span>
          </a>
          {state.whatsapp && (
            <a
              href={`https://wa.me/${state.whatsapp.replace("+", "")}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 hover:bg-white/15"
            >
              <ChatIcon width={20} height={20} className="text-emerald-400" />
              <span>
                <span className="block text-xs text-slate-400">WhatsApp</span>
                <span className="font-semibold">{formatPkMobile(state.whatsapp)}</span>
              </span>
            </a>
          )}
          {state.conversationId ? (
            <ButtonLink href={`/dashboard/messages/${state.conversationId}`} variant="outline-light" className="w-full">
              <ChatIcon width={18} height={18} /> Open chat
            </ButtonLink>
          ) : state.canMessage ? (
            <form action={startChat}>
              {hidden}
              <Button type="submit" variant="outline-light" className="w-full">
                <ChatIcon width={18} height={18} /> Send a message
              </Button>
            </form>
          ) : (
            <p className="text-xs text-slate-400">
              Want to chat on AutoNest?{" "}
              <Link href={`${packagesHref}&need=messaging`} className="font-semibold text-accent-400 hover:underline">
                Get a package with chat
              </Link>
            </p>
          )}
        </div>
      )}

      {(state.kind === "guest" || state.kind === "locked") && (
        <>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            To stop spam and fake buyers, the seller&rsquo;s number is shown after you get a contact package.
          </p>
          <div className="mt-5 grid gap-3">
            {state.kind === "locked" && state.canUnlock ? (
              <form action={unlockContact}>
                {hidden}
                <Button type="submit" className="w-full">
                  <PhoneIcon width={18} height={18} /> Show phone number
                </Button>
                <p className="mt-2 text-center text-xs text-slate-400">Uses 1 number from your package</p>
              </form>
            ) : (
              <ButtonLink href={state.kind === "guest" ? `/login?next=${encodeURIComponent(packagesHref)}` : packagesHref} className="w-full">
                <PhoneIcon width={18} height={18} /> Show phone number
              </ButtonLink>
            )}
            {state.kind === "locked" && state.canMessage && state.canUnlock ? (
              <form action={startChat}>
                {hidden}
                <Button type="submit" variant="outline-light" className="w-full">
                  <ChatIcon width={18} height={18} /> Send a message
                </Button>
              </form>
            ) : (
              <ButtonLink
                href={state.kind === "guest" ? `/login?next=${encodeURIComponent(`${packagesHref}&need=messaging`)}` : `${packagesHref}&need=messaging`}
                variant="outline-light"
                className="w-full"
              >
                <ChatIcon width={18} height={18} /> Send a message
              </ButtonLink>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function ContactBoxSkeleton() {
  return <div className="h-64 animate-pulse rounded-2xl bg-navy-900" aria-hidden />;
}
