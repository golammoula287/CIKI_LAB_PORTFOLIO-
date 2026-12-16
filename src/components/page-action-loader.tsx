"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function LoaderMonitor() {
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const show = () => {
      setLoading(true);
      clearTimeout(timeout);
      timeout = setTimeout(() => setLoading(false), 12000);
    };
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      if (
        link.target === "_blank" ||
        link.hasAttribute("download") ||
        link.origin !== window.location.origin ||
        link.pathname + link.search ===
          window.location.pathname + window.location.search
      )
        return;
      show();
    };
    const onSubmit = (event: SubmitEvent) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (form.hasAttribute("data-skip-page-loader")) return;
      if (form.method.toLowerCase() === "get" || form.hasAttribute("action"))
        show();
    };
    const onActionStart = () => show();
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    document.addEventListener("page-action-start", onActionStart);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      document.removeEventListener("page-action-start", onActionStart);
    };
  }, []);

  if (!loading) return null;
  return (
    <div className="page-action-loader" role="status" aria-live="polite">
      <span className="page-action-loader-spinner" aria-hidden="true" />
      <span>Loading…</span>
    </div>
  );
}

export function PageActionLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return (
    <div className="page-action-loader-root">
      <LoaderMonitor key={`${pathname}?${searchParams.toString()}`} />
    </div>
  );
}
