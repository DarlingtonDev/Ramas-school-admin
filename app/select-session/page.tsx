"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { GraduationCap, CalendarDays, PlusCircle } from "lucide-react";

type AcademicSession = {
  id: string;
  label: string;
  start_year: number | null;
  created_at: string;
};

type Term = {
  id: string;
  session_id: string;
  term_number: number;
  name: string;
  start_date: string | null;
  end_date: string | null;
};

type SessionWithTerms = AcademicSession & {
  terms: Term[];
};

export default function SelectSessionPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionWithTerms[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [continuing, setContinuing] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedTermId, setSelectedTermId] = useState<string | null>(null);
  const [newSessionLabel, setNewSessionLabel] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadSessions() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("academic_sessions")
        .select("id, label, start_year, created_at, terms:terms(id, session_id, term_number, name, start_date, end_date)")
        .order("start_year", { ascending: false });

      if (error) {
        console.error(error);
        setError("Unable to load sessions from Supabase. Please check that the academic_sessions and terms tables exist.");
        setLoading(false);
        return;
      }

      const casted = (data || []) as SessionWithTerms[];
      setSessions(casted);

      // Preselect the most recent session + first term if available
      if (casted.length > 0) {
        const first = casted[0];
        setSelectedSessionId(first.id);
        if (first.terms?.length > 0) {
          const sortedTerms = [...first.terms].sort((a, b) => a.term_number - b.term_number);
          setSelectedTermId(sortedTerms[0]?.id ?? null);
        }
      }

      setLoading(false);
    }

    loadSessions();
  }, []);

  async function handleCreateSession(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newSessionLabel.trim()) {
      setError("Please enter a session label, e.g. 2025/2026");
      return;
    }

    setError(null);
    setCreating(true);

    try {
      const supabase = createClient();

      // Basic guess of start year from label like "2025/2026"
      const yearMatch = newSessionLabel.match(/\d{4}/);
      const startYear = yearMatch ? parseInt(yearMatch[0], 10) : new Date().getFullYear();
      const nextYear = startYear + 1;

      // Sensible default academic dates (editable later in the calendar).
      // Note: Nigeria term dates vary by school; these are starting points.
      const defaultTerms: Array<
        Partial<Term> & {
          start_date: string;
          end_date: string;
        }
      > = [
        {
          term_number: 1,
          name: "First Term",
          start_date: `${startYear}-09-01`,
          end_date: `${startYear}-12-20`,
        },
        {
          term_number: 2,
          name: "Second Term",
          start_date: `${nextYear}-01-06`,
          end_date: `${nextYear}-03-28`,
        },
        {
          term_number: 3,
          name: "Third Term",
          start_date: `${nextYear}-04-01`,
          end_date: `${nextYear}-07-30`,
        },
      ];

      const { data: sessionData, error: sessionError } = await supabase
        .from("academic_sessions")
        .insert({
          label: newSessionLabel.trim(),
          start_year: startYear,
        })
        .select("id, label, start_year, created_at")
        .single();

      if (sessionError || !sessionData) {
        console.error(sessionError);
        setError("Unable to create session. Please confirm the academic_sessions table exists.");
        setCreating(false);
        return;
      }

      const createdSessionId = sessionData.id as string;

      const { data: createdTerms, error: termError } = await supabase
        .from("terms")
        .insert(
          defaultTerms.map((t) => ({
            session_id: createdSessionId,
            term_number: t.term_number,
            name: t.name,
            start_date: t.start_date,
            end_date: t.end_date,
          })),
        )
        .select("id, session_id, term_number, name, start_date, end_date");

      if (termError || !createdTerms) {
        console.error(termError);
        setError("Session created but terms could not be seeded. Please check the terms table.");
        setCreating(false);
        return;
      }

      // Seed default key events for each term.
      // These can be updated/removed in the Calendar UI.
      const term1 = createdTerms.find((t) => t.term_number === 1);
      const term2 = createdTerms.find((t) => t.term_number === 2);
      const term3 = createdTerms.find((t) => t.term_number === 3);

      const defaultEvents: Array<{
        term_id: string;
        event_type: string;
        title: string;
        start_date: string;
        end_date?: string;
        notes?: string | null;
        sort_order: number;
      }> = [];

      if (term1) {
        defaultEvents.push(
          {
            term_id: term1.id,
            event_type: "term_start",
            title: "Term Begins",
            start_date: `${startYear}-09-01`,
            sort_order: 1,
          },
          {
            term_id: term1.id,
            event_type: "mid_term_break",
            title: "Mid-Term Break",
            start_date: `${startYear}-10-15`,
            end_date: `${startYear}-10-19`,
            sort_order: 2,
          },
          {
            term_id: term1.id,
            event_type: "exam",
            title: "Term Examinations",
            start_date: `${startYear}-11-18`,
            end_date: `${startYear}-11-22`,
            sort_order: 3,
          },
          {
            term_id: term1.id,
            event_type: "holiday",
            title: "Christmas/New Year Holidays",
            start_date: `${startYear}-12-21`,
            end_date: `${nextYear}-01-05`,
            sort_order: 4,
          },
          {
            term_id: term1.id,
            event_type: "end_of_term",
            title: "End of First Term",
            start_date: `${startYear}-12-20`,
            sort_order: 5,
          },
        );
      }

      if (term2) {
        defaultEvents.push(
          {
            term_id: term2.id,
            event_type: "term_start",
            title: "Second Term Begins",
            start_date: `${nextYear}-01-06`,
            sort_order: 1,
          },
          {
            term_id: term2.id,
            event_type: "mid_term_break",
            title: "Mid-Term Break",
            start_date: `${nextYear}-02-16`,
            end_date: `${nextYear}-02-20`,
            sort_order: 2,
          },
          {
            term_id: term2.id,
            event_type: "exam",
            title: "Second Term Examinations",
            start_date: `${nextYear}-03-10`,
            end_date: `${nextYear}-03-14`,
            sort_order: 3,
          },
          {
            term_id: term2.id,
            event_type: "holiday",
            title: "Easter / Spring Break",
            start_date: `${nextYear}-03-15`,
            end_date: `${nextYear}-03-27`,
            sort_order: 4,
          },
          {
            term_id: term2.id,
            event_type: "end_of_term",
            title: "End of Second Term",
            start_date: `${nextYear}-03-28`,
            sort_order: 5,
          },
        );
      }

      if (term3) {
        defaultEvents.push(
          {
            term_id: term3.id,
            event_type: "term_start",
            title: "Third Term Begins",
            start_date: `${nextYear}-04-01`,
            sort_order: 1,
          },
          {
            term_id: term3.id,
            event_type: "mid_term_break",
            title: "Mid-Term Break",
            start_date: `${nextYear}-05-18`,
            end_date: `${nextYear}-05-22`,
            sort_order: 2,
          },
          {
            term_id: term3.id,
            event_type: "exam",
            title: "Third Term Examinations",
            start_date: `${nextYear}-06-10`,
            end_date: `${nextYear}-06-14`,
            sort_order: 3,
          },
          {
            term_id: term3.id,
            event_type: "holiday",
            title: "Interim Holiday Break",
            start_date: `${nextYear}-07-01`,
            end_date: `${nextYear}-07-05`,
            sort_order: 4,
          },
          {
            term_id: term3.id,
            event_type: "end_of_term",
            title: "End of Third Term",
            start_date: `${nextYear}-07-30`,
            sort_order: 5,
          },
        );
      }

      if (defaultEvents.length > 0) {
        const { error: eventError } = await supabase.from("term_events").insert(
          defaultEvents.map((ev) => ({
            term_id: ev.term_id,
            event_type: ev.event_type,
            title: ev.title,
            start_date: ev.start_date,
            end_date: ev.end_date ?? null,
            notes: ev.notes ?? null,
            sort_order: ev.sort_order,
          })),
        );

        if (eventError) {
          console.error(eventError);
          setError("Session created but default term events could not be seeded. You can add them later in Calendar.");
          setCreating(false);
          return;
        }
      }

      const fullSession: SessionWithTerms = {
        ...(sessionData as AcademicSession),
        terms: createdTerms as Term[],
      };

      setSessions((prev) => [fullSession, ...(prev || [])]);
      setSelectedSessionId(fullSession.id);

      const firstTerm = [...fullSession.terms].sort((a, b) => a.term_number - b.term_number)[0];
      setSelectedTermId(firstTerm?.id ?? null);

      setNewSessionLabel("");
    } finally {
      setCreating(false);
    }
  }

  function handleContinue() {
    if (!selectedSessionId || !selectedTermId) {
      setError("Please select both a session and a term to continue.");
      return;
    }

    setError(null);

    const maxAge = 60 * 60 * 4; // 4 hours
    document.cookie = `ramas_active_session_id=${selectedSessionId}; path=/; max-age=${maxAge}`;
    document.cookie = `ramas_active_term_id=${selectedTermId}; path=/; max-age=${maxAge}`;

    setContinuing(true);
    router.replace("/");
    router.refresh();
  }

  const activeSession = sessions?.find((s) => s.id === selectedSessionId) || null;
  const activeTerms = activeSession?.terms
    ? [...activeSession.terms].sort((a, b) => a.term_number - b.term_number)
    : [];

  return (
    <div className="min-h-screen bg-background">
      <main className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <GraduationCap className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  Choose Session &amp; Term
                </h1>
                <p className="text-sm text-muted-foreground">
                  Each session has First, Second and Third term. Your data will be scoped to
                  the active term.
                </p>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Existing sessions</CardTitle>
                <CardDescription>
                  Pick an academic session and term to work with.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex items-center justify-center py-10 text-muted-foreground">
                    <Spinner className="mr-2" />
                    Loading sessions...
                  </div>
                ) : !sessions || sessions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No sessions found yet. Create a new academic session on the right.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {sessions.map((session) => {
                      const isActive = session.id === selectedSessionId;
                      const years =
                        session.label ||
                        (session.start_year ? `${session.start_year}/${session.start_year + 1}` : "Session");

                      return (
                        <button
                          key={session.id}
                          type="button"
                          onClick={() => {
                            setSelectedSessionId(session.id);
                            const first = [...(session.terms || [])].sort(
                              (a, b) => a.term_number - b.term_number,
                            )[0];
                            setSelectedTermId(first?.id ?? null);
                          }}
                          className={[
                            "w-full flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors",
                            isActive
                              ? "border-primary bg-primary/5"
                              : "border-border hover:border-primary/40 hover:bg-secondary/40",
                          ].join(" ")}
                        >
                          <div className="flex flex-col gap-1">
                            <span className="font-medium text-sm">{years}</span>
                            <span className="text-xs text-muted-foreground">
                              {session.terms?.length || 0} term
                              {(session.terms?.length || 0) === 1 ? "" : "s"} configured
                            </span>
                          </div>
                          <Badge variant={isActive ? "default" : "secondary"}>
                            Active
                          </Badge>
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeSession && activeTerms.length > 0 && (
                  <div className="mt-6 space-y-3">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Terms in {activeSession.label}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeTerms.map((term) => {
                        const isSelected = term.id === selectedTermId;
                        return (
                          <Button
                            key={term.id}
                            type="button"
                            size="sm"
                            variant={isSelected ? "default" : "outline"}
                            className="min-h-[32px] px-3 text-xs"
                            onClick={() => setSelectedTermId(term.id)}
                          >
                            <CalendarDays className="h-3 w-3 mr-1.5" />
                            {term.name}
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Start a new session</CardTitle>
                <CardDescription>
                  Create a new academic year and automatically generate its three terms.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateSession}>
                  <FieldGroup>
                    <Field>
                      <FieldLabel htmlFor="sessionLabel">
                        Session label (e.g. 2025/2026)
                      </FieldLabel>
                      <Input
                        id="sessionLabel"
                        name="sessionLabel"
                        placeholder="2025/2026"
                        value={newSessionLabel}
                        onChange={(e) => setNewSessionLabel(e.target.value)}
                        className="min-h-[44px]"
                      />
                    </Field>

                    {error && (
                      <p className="text-sm text-destructive" role="alert">
                        {error}
                      </p>
                    )}

                    <Button
                      type="submit"
                      disabled={creating}
                      className="w-full min-h-[44px]"
                    >
                      {creating && <Spinner className="mr-2" />}
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Create session &amp; terms
                    </Button>
                  </FieldGroup>
                </form>

                <div className="mt-6 border-t pt-4 space-y-3 text-xs text-muted-foreground">
                  <p className="font-medium flex items-center gap-2">
                    <CalendarDays className="h-3 w-3" />
                    How sessions work
                  </p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Each session has First, Second and Third term.</li>
                    <li>Students, payments and calendars are linked to a term.</li>
                    <li>You can still view previous sessions years later.</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              size="lg"
              className="min-h-[44px] px-6"
              onClick={handleContinue}
              disabled={!selectedSessionId || !selectedTermId || continuing}
            >
              {continuing ? <Spinner className="mr-2" /> : null}
              {continuing ? "Opening dashboard..." : "Continue to dashboard"}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}

