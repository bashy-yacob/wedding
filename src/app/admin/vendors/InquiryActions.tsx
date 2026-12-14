"use client";

import { useTransition } from "react";
import { markInquiry } from "./actions";

export function MarkHandled({ id, handled }: { id: number; handled: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(async () => void (await markInquiry(id, !handled)))}
      className="admin-btn !px-3 !py-1.5 !text-[13px]"
      data-variant="ghost"
    >
      {handled ? "סמני כלא טופלה" : "סמני כטופלה"}
    </button>
  );
}

export function CopyText({ text, label }: { text: string; label: string }) {
  return (
    <button
      type="button"
      onClick={() => void navigator.clipboard?.writeText(text)}
      className="admin-btn"
    >
      {label}
    </button>
  );
}
