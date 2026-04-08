import { cookies } from "next/headers";

export type ActiveContext = {
  sessionId: string | null;
  termId: string | null;
};

export async function getActiveSessionAndTerm(): Promise<ActiveContext> {
  const cookieStore = await cookies();
  const session = cookieStore.get("ramas_active_session_id")?.value ?? null;
  const term = cookieStore.get("ramas_active_term_id")?.value ?? null;

  return {
    sessionId: session,
    termId: term,
  };
}

