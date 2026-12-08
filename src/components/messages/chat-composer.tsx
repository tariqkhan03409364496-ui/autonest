"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { sendMessage, type SendState } from "@/lib/contact/actions";

const initial: SendState = { status: "idle" };

/** Message box. Also checks for new messages every 10 seconds while the chat is open. */
export function ChatComposer({ conversationId, disabledReason }: { conversationId: string; disabledReason?: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(sendMessage, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "sent") {
      formRef.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 10_000);
    return () => clearInterval(t);
  }, [router]);

  useEffect(() => {
    document.getElementById("chat-end")?.scrollIntoView({ block: "end" });
  });

  if (disabledReason) {
    return <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{disabledReason}</p>;
  }

  return (
    <form ref={formRef} action={action} className="space-y-2">
      <input type="hidden" name="conversationId" value={conversationId} />
      <label htmlFor="body" className="sr-only">
        Your message
      </label>
      <div className="flex gap-2">
        <textarea
          id="body"
          name="body"
          rows={2}
          required
          maxLength={2000}
          placeholder="Write a message…"
          className="min-h-12 flex-1 resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-ink placeholder:text-slate-400 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/30"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <Button type="submit" disabled={pending} className="self-end">
          {pending ? "Sending…" : "Send"}
        </Button>
      </div>
      {state.status === "error" && (
        <p role="alert" className="text-sm text-red-600">
          {state.message}
        </p>
      )}
      <p className="text-xs text-muted">Never pay a deposit before seeing the car. Report anyone asking for money in advance.</p>
    </form>
  );
}
