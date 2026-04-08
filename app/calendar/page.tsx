import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveSessionAndTerm } from "@/lib/session/active-term";
import { Navigation } from "@/components/navigation";
import { TermCalendar } from "@/components/term-calendar/TermCalendar";

export default async function CalendarPage() {
  const { sessionId, termId } = await getActiveSessionAndTerm();

  if (!sessionId || !termId) {
    redirect("/select-session");
  }

  const supabase = await createClient();

  const [{ data: session }, { data: term }, { data: events }] = await Promise.all([
    supabase.from("academic_sessions").select("*").eq("id", sessionId).single(),
    supabase.from("terms").select("*").eq("id", termId).single(),
    supabase
      .from("term_events")
      .select("*")
      .eq("term_id", termId)
      .order("start_date", { ascending: true }),
  ]);

  if (!session || !term) {
    redirect("/select-session");
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-6">
        <TermCalendar session={session} term={term} events={events ?? []} />
      </main>
    </div>
  );
}

