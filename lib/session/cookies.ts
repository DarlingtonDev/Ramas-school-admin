"use client";

export function setActiveSessionAndTerm(sessionId: string, termId: string) {
  const maxAge = 60 * 60 * 4; // 4 hours
  document.cookie = `ramas_active_session_id=${sessionId}; path=/; max-age=${maxAge}`;
  document.cookie = `ramas_active_term_id=${termId}; path=/; max-age=${maxAge}`;
}

