import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ChatComposer } from "@/components/messages/chat-composer";
import { Container } from "@/components/ui/container";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { getCurrentUser } from "@/lib/auth/session";
import { getConversation } from "@/lib/data/messages";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Chat", robots: { index: false } };

async function Thread({ params }: { params: PageProps<"/dashboard/messages/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/dashboard/messages/${id}`);

  const convo = await getConversation(id, user.id);
  if (!convo) notFound();
  const { summary, messages } = convo;

  // Buyers need a package with chat to keep writing. Sellers can always reply.
  let disabledReason: string | undefined;
  if (summary.role === "buyer" && summary.carId) {
    const supabase = await createClient();
    const { data: canWrite } = await supabase.rpc("has_messaging_access", { p_car_id: summary.carId });
    if (!canWrite) disabledReason = "Your chat package has ended or this ad is no longer for sale. Get a package with chat to keep messaging.";
  } else if (summary.role === "buyer") {
    disabledReason = "This ad has been removed, so the chat is closed.";
  }

  const dayOf = (iso: string) => new Date(iso).toLocaleDateString("en-PK", { timeZone: "Asia/Karachi", weekday: "short", day: "numeric", month: "short" });
  const items = messages.map((m, i) => ({ ...m, day: dayOf(m.createdAt), showDay: i === 0 || dayOf(messages[i - 1].createdAt) !== dayOf(m.createdAt) }));
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
        <Link href="/dashboard/messages" aria-label="Back to messages" className="-ml-1 rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-ink">
          <ChevronLeftIcon width={22} height={22} />
        </Link>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy-900 font-bold text-accent-400">
          {summary.otherName.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h1 className="truncate font-semibold text-ink">{summary.otherName}</h1>
          <p className="truncate text-xs text-muted">
            {summary.role === "buyer" ? "Seller" : "Buyer"} ·{" "}
            {summary.carId && summary.carTitle ? (
              <Link href={`/cars/${summary.carId}`} className="hover:underline">
                {summary.carTitle}
              </Link>
            ) : (
              "Ad no longer available"
            )}
          </p>
        </div>
      </div>

      <ol className="max-h-[60vh] min-h-64 space-y-2 overflow-y-auto bg-surface px-4 py-5 sm:px-5" aria-label="Messages">
        {messages.length === 0 && <li className="py-10 text-center text-sm text-muted">Say hello and ask about the car.</li>}
        {items.map((m) => {
          return (
            <li key={m.id}>
              {m.showDay && <p className="my-3 text-center text-xs font-medium text-muted">{m.day}</p>}
              <div className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm sm:max-w-[70%] ${
                    m.mine ? "rounded-br-md bg-navy-900 text-white" : "rounded-bl-md bg-white text-ink ring-1 ring-slate-200"
                  }`}
                >
                  <p className="whitespace-pre-line break-words">{m.body}</p>
                  <p className={`mt-1 text-right text-[11px] ${m.mine ? "text-slate-400" : "text-muted"}`}>
                    {new Date(m.createdAt).toLocaleTimeString("en-PK", { timeZone: "Asia/Karachi", hour: "numeric", minute: "2-digit" })}
                    {m.mine && (m.readAt ? " · Seen" : "")}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
        <li id="chat-end" aria-hidden />
      </ol>

      <div className="border-t border-slate-100 p-4 sm:p-5">
        <ChatComposer conversationId={summary.id} disabledReason={disabledReason} />
      </div>
    </div>
  );
}

export default function ChatPage({ params }: PageProps<"/dashboard/messages/[id]">) {
  return (
    <div className="bg-surface">
      <Container size="3xl" className="py-6 sm:py-10">
        <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
          <Thread params={params} />
        </Suspense>
      </Container>
    </div>
  );
}
