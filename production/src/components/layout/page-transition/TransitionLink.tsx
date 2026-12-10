"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { usePageTransition } from "./PageTransitionProvider";

type Props = Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & { href: string };

/** Keep the real Next Link (prefetch, keyboard, new tabs and default fallback). */
export default function TransitionLink({ href, ...props }: Props) {
  const start = usePageTransition();
  return (
    <Link {...props} href={href}
      onNavigate={(event) => {
        if (props.as || props.target && props.target !== "_self" || props.download) return;
        if (start?.(href, { replace: props.replace, scroll: props.scroll })) event.preventDefault();
      }}
    />
  );
}
