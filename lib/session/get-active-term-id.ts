"use client";

export function getActiveTermId(): string | null {
  const cookies = document.cookie.split(";").map((c) => c.trim());
  const termCookie = cookies.find((c) => c.startsWith("ramas_active_term_id="));
  return termCookie ? termCookie.split("=")[1] ?? null : null;
}

