import type { ComponentProps } from "react";

/** Page width and side padding. Use it everywhere so sections line up. */
export function Container({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`} {...props} />;
}
