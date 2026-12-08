import Link from "next/link";
import { BellIcon } from "@/components/ui/icons";

export function NotificationBell({ unread }: { unread: number }) {
  const label = unread ? `Notifications, ${unread} unread` : "Notifications";
  return (
    <Link
      href="/dashboard/notifications"
      aria-label={label}
      title={label}
      className="relative flex size-10 items-center justify-center rounded-lg text-slate-200 hover:bg-white/5 hover:text-white"
    >
      <BellIcon width={22} height={22} />
      {unread > 0 && (
        <span className="absolute right-1 top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-navy-950">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
