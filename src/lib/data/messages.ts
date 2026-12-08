import "server-only";
import { createClient } from "@/lib/supabase/server";

export type ConversationSummary = {
  id: string;
  role: "buyer" | "seller";
  otherName: string;
  carTitle: string | null;
  carId: string | null;
  lastMessage: { body: string; createdAt: string; mine: boolean } | null;
  lastMessageAt: string;
  unread: number;
};

type Row = {
  id: string;
  buyer_id: string;
  seller_id: string;
  car_id: string | null;
  last_message_at: string;
  car: { title: string } | null;
  buyer: { full_name: string } | null;
  seller: { full_name: string } | null;
  messages: { body: string; created_at: string; sender_id: string }[];
};

const COLUMNS = `id, buyer_id, seller_id, car_id, last_message_at,
  car:cars(title),
  buyer:public_profiles!conversations_buyer_id_fkey(full_name),
  seller:public_profiles!conversations_seller_id_fkey(full_name),
  messages(body, created_at, sender_id)`;

function toSummary(r: Row, userId: string, unread: number): ConversationSummary {
  const role = r.buyer_id === userId ? "buyer" : "seller";
  const last = r.messages[0];
  return {
    id: r.id,
    role,
    otherName: (role === "buyer" ? r.seller?.full_name : r.buyer?.full_name) || (role === "buyer" ? "Seller" : "Buyer"),
    carTitle: r.car?.title ?? null,
    carId: r.car_id,
    lastMessage: last ? { body: last.body, createdAt: last.created_at, mine: last.sender_id === userId } : null,
    lastMessageAt: r.last_message_at,
    unread,
  };
}

/** My chats, newest first. RLS only returns chats I am part of. */
export async function getConversations(userId: string): Promise<ConversationSummary[]> {
  const supabase = await createClient();
  const [convs, unread] = await Promise.all([
    supabase
      .from("conversations")
      .select(COLUMNS)
      .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
      .order("last_message_at", { ascending: false })
      .order("created_at", { referencedTable: "messages", ascending: false })
      .limit(1, { referencedTable: "messages" })
      .limit(100)
      .returns<Row[]>(),
    supabase.from("messages").select("conversation_id").is("read_at", null).neq("sender_id", userId),
  ]);
  if (convs.error) throw new Error(`conversations failed: ${convs.error.message}`);
  const counts = new Map<string, number>();
  for (const m of unread.data ?? []) counts.set(m.conversation_id, (counts.get(m.conversation_id) ?? 0) + 1);
  return convs.data.map((r) => toSummary(r, userId, counts.get(r.id) ?? 0));
}

export type ChatMessage = { id: string; body: string; createdAt: string; mine: boolean; readAt: string | null };

export async function getConversation(id: string, userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversations")
    .select(COLUMNS)
    .eq("id", id)
    .order("created_at", { referencedTable: "messages", ascending: false })
    .limit(1, { referencedTable: "messages" })
    .maybeSingle<Row>();
  if (error) throw new Error(`conversation failed: ${error.message}`);
  if (!data || (data.buyer_id !== userId && data.seller_id !== userId)) return null;

  const { data: msgs, error: msgError } = await supabase
    .from("messages")
    .select("id, body, created_at, sender_id, read_at")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true })
    .limit(500);
  if (msgError) throw new Error(`messages failed: ${msgError.message}`);

  // Mark the other person's messages as read.
  await supabase.rpc("mark_conversation_read", { p_conversation_id: id });

  return {
    summary: toSummary(data, userId, 0),
    messages: msgs.map((m) => ({ id: m.id, body: m.body, createdAt: m.created_at, mine: m.sender_id === userId, readAt: m.read_at })),
  };
}
