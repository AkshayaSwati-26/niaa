"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [pending, setPending] = useState(false);
  const timer = useRef<number>();

  useEffect(() => {
    setPending(false);
    window.clearTimeout(timer.current);
  }, [pathname]);

  useEffect(() => {
    const click = (event: MouseEvent) => {
      const link = (event.target as HTMLElement | null)?.closest("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = new URL(link.href, location.href);
      if (target.origin !== location.origin || target.pathname === location.pathname) return;
      setPending(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setPending(false), 2000);
    };
    document.addEventListener("click", click, true);
    return () => {
      document.removeEventListener("click", click, true);
      window.clearTimeout(timer.current);
    };
  }, []);

  return <>
    <div aria-hidden="true" className={'pointer-events-none fixed inset-x-0 top-0 z-[120] h-[2px] origin-left bg-[#C9A24B] transition-transform duration-300 ' + (pending ? 'scale-x-75' : 'scale-x-0')} />
    <div key={pathname}>{children}</div>
  </>;
}
