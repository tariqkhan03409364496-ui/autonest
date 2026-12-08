import type { ComponentProps } from "react";

const widths = {
  "7xl": "max-w-7xl",
  "4xl": "max-w-4xl",
  "3xl": "max-w-3xl",
} as const;

/**
 * Page width and side padding. Use it everywhere so sections line up.
 * Pass `size` for narrower pages (a max-w class in className would clash).
 */
export function Container({ className = "", size = "7xl", ...props }: ComponentProps<"div"> & { size?: keyof typeof widths }) {
  return <div className={`mx-auto w-full ${widths[size]} px-4 sm:px-6 lg:px-8 ${className}`} {...props} />;
}
