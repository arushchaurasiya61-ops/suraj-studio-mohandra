"use client";

import { useEffect } from "react";

function isTextInput(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if (el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable) {
    return true;
  }
  if (el.tagName === "INPUT") {
    const type = (el as HTMLInputElement).type.toLowerCase();
    return !["checkbox", "radio", "button", "submit", "reset", "file", "range", "color"].includes(type);
  }
  return false;
}

export default function KeyboardFocusGuard() {
  useEffect(() => {
    const scrollActiveIntoView = () => {
      const isCompact = window.innerWidth <= 900 || window.matchMedia("(pointer: coarse)").matches;
      if (!isCompact) return;
      const active = document.activeElement;
      if (!isTextInput(active)) return;

      window.setTimeout(() => {
        active.scrollIntoView({
          behavior: "smooth",
          block: "center",
          inline: "nearest",
        });
      }, 260);
    };

    const onFocusIn = (e: FocusEvent) => {
      if (isTextInput(e.target as Element | null)) {
        scrollActiveIntoView();
      }
    };

    const vv = window.visualViewport;
    const onViewportResize = () => {
      if (!vv) return;
      const kbHeight = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty("--kb-offset", `${Math.round(kbHeight)}px`);
      if (kbHeight > 120) {
        scrollActiveIntoView();
      }
    };

    document.addEventListener("focusin", onFocusIn, { passive: true });
    vv?.addEventListener("resize", onViewportResize);

    return () => {
      document.removeEventListener("focusin", onFocusIn);
      vv?.removeEventListener("resize", onViewportResize);
      document.documentElement.style.removeProperty("--kb-offset");
    };
  }, []);

  return null;
}