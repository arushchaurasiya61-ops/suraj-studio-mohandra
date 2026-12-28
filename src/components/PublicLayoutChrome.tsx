"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function PublicLayoutChrome({
  header,
  footer,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname() || "/";
  const hidePublicChrome =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/invite");

  if (hidePublicChrome) {
    return <>{children}</>;
  }

  return (
    <>
      {header}
      {children}
      {footer}
    </>
  );
}