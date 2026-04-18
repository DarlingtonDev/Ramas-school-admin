"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Spinner } from "@/components/ui/spinner";

import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  CalendarDays,
  Clock,
} from "lucide-react";

import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isWithinInterval,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";

type Session = {
  id: string;
  label: string;
};

type Term = {
  id: string;
  term_number: number;
  name: string;
  start_date: string | null;
  end_date: string | null;
};

type TermEvent = {
  id: string;
  term_id: string;
  event_type: string;
  title: string;
  start_date: string;
  end_date: string | null;
  notes: string | null;
  sort_order: number | null;
};

const EVENT_TYPES: Array<{ value: string; label: string }> = [
  { value: "term_start", label: "Term Start" },
  { value: "mid_term_break", label: "Mid-Term Break" },
  { value: "exam", label: "Exams" },
  { value: "holiday", label: "Holiday" },
  { value: "end_of_term", label: "End Of Term" },
  { value: "custom", label: "Custom Event" },
];

function eventTypeToBadge(eventType: string) {
  switch (eventType) {
    case "term_start":
      return { variant: "default" as const, className: "bg-primary/90 text-primary-foreground" };
    case "mid_term_break":
      return { variant: "secondary" as const, className: "bg-accent/80 text-accent-foreground" };
    case "exam":
      return { variant: "destructive" as const, className: "bg-destructive text-white" };
    case "holiday":
      return { variant: "outline" as const, className: "border-secondary text-secondary-foreground" };
    case "end_of_term":
      return { variant: "outline" as const, className: "border-primary/60 text-primary" };
    default:
      return { variant: "secondary" as const, className: "bg-muted text-foreground/80" };
  }
}

function formatDateRange(startDate: string, endDate: string | null) {
  const start = parseISO(startDate);
  if (!endDate) return format(start, "d MMM yyyy");
  const end = parseISO(endDate);
  return `${format(start, "d MMM yyyy")} - ${format(end, "d MMM yyyy")}`;
}

export function TermCalendar({ session, term, events }: { session: Session; term: Term; events: TermEvent[] }) {
  const router = useRouter();
  const initialView = startOfMonth(term.start_date ? parseISO(term.start_date) : new Date());

  const [viewMonth, setViewMonth] = useState<Date>(initialView);
  const [submitting, setSubmitting] = useState(false);
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  const [eventType, setEventType] = useState("custom");
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState<string>("");
  const [notes, setNotes] = useState("");

  const termStartMonth = term.start_date ? startOfMonth(parseISO(term.start_date)) : null;
  const termEndMonth = term.end_date ? startOfMonth(parseISO(term.end_date)) : null;

  const canPrev = termStartMonth ? !isSameMonth(viewMonth, termStartMonth) : true;
  const canNext = termEndMonth ? isSameMonth(viewMonth, termEndMonth) ? false : true : true;

  const monthDays = useMemo(() => {
    const monthStart = startOfMonth(viewMonth);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const gridEnd = endOfWeek(endOfMonth(monthStart), { weekStartsOn: 1 });

    const days: Date[] = [];
    let d = gridStart;
    while (d <= gridEnd) {
      days.push(d);
      d = addDays(d, 1);
    }
    return days;
  }, [viewMonth]);

  function dayEvents(day: Date) {
    return events
      .map((e) => {
        const start = parseISO(e.start_date);
        const end = e.end_date ? parseISO(e.end_date) : start;
        return { e, inRange: isWithinInterval(day, { start, end }) };
      })
      .filter((x) => x.inRange)
      .map((x) => x.e);
  }

  const keyEvents = useMemo(() => {
    function firstByType(type: string) {
      const filtered = events
        .filter((e) => e.event_type === type)
        .sort((a, b) => parseISO(a.start_date).getTime() - parseISO(b.start_date).getTime());
      return filtered[0] ?? null;
    }

    const start = firstByType("term_start");
    const mid = firstByType("mid_term_break");
    const end = firstByType("end_of_term");
    const exam = firstByType("exam");

    const holidays = events
      .filter((e) => e.event_type === "holiday")
      .sort((a, b) => parseISO(a.start_date).getTime() - parseISO(b.start_date).getTime());

    return { start, mid, end, exam, holidays };
  }, [events]);

  function resetFormToCreate(defaultType: string, defaultDate?: string) {
    setEditingEventId(null);
    setEventType(defaultType);
    setTitle("");
    setNotes("");
    setStartDate(defaultDate ?? format(new Date(), "yyyy-MM-dd"));
    setEndDate("");
    setFormError(null);
  }

  function loadFormForEdit(e: TermEvent) {
    setEditingEventId(e.id);
    setEventType(e.event_type);
    setTitle(e.title);
    setStartDate(e.start_date);
    setEndDate(e.end_date ?? "");
    setNotes(e.notes ?? "");
    setFormError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError("Title is required.");
      return;
    }

    if (!startDate) {
      setFormError("Start date is required.");
      return;
    }

    if (endDate && endDate < startDate) {
      setFormError("End date cannot be earlier than start date.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();

      const payload = {
        term_id: term.id,
        event_type: eventType,
        title: title.trim(),
        start_date: startDate,
        end_date: endDate ? endDate : null,
        notes: notes.trim() ? notes.trim() : null,
      };

      if (editingEventId) {
        const { error } = await supabase.from("term_events").update(payload).eq("id", editingEventId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("term_events").insert(payload);
        if (error) throw error;
      }

      router.refresh();
      resetFormToCreate("custom", startDate);
    } catch (err: any) {
      setFormError(err?.message ?? "Unable to save event.");
    } finally {
      setSubmitting(false);
    }
  }

  const sortedEvents = useMemo(
    () =>
      [...events].sort(
        (a, b) => parseISO(a.start_date).getTime() - parseISO(b.start_date).getTime(),
      ),
    [events],
  );

  const monthLabel = format(viewMonth, "MMMM yyyy");

  return (
    <div className="grid lg:grid-cols-[1fr,380px] gap-6">
      {/* Left: Calendar */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CalendarDays className="h-4 w-4" />
              <span>
                {session.label} • {term.name}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-foreground mt-1">Term Calendar</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Plan term activities: breaks, exams, holidays, and key dates.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10"
              onClick={() => setViewMonth(addMonths(viewMonth, -1))}
              disabled={!canPrev}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="hidden sm:block text-sm font-medium text-foreground px-2">
              {monthLabel}
            </div>
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10"
              onClick={() => setViewMonth(addMonths(viewMonth, 1))}
              disabled={!canNext}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Key dates overview */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
          {keyEvents.start ? (
            <Card className="p-3 border-primary/30">
              <CardContent className="p-0">
                <div className="flex items-center justify-between gap-2">
                  <Badge className="bg-primary text-primary-foreground">Start</Badge>
                </div>
                <p className="font-semibold mt-2 text-sm truncate">{keyEvents.start.title}</p>
                <p className="text-xs text-muted-foreground mt-1">{formatDateRange(keyEvents.start.start_date, keyEvents.start.end_date)}</p>
              </CardContent>
            </Card>
          ) : (
            <Card className="p-3">
              <CardContent className="p-0">
                <Badge variant="outline">Start</Badge>
                <p className="text-sm text-muted-foreground mt-2">Add term start date</p>
              </CardContent>
            </Card>
          )}

          {keyEvents.mid ? (
            <Card className="p-3 border-accent/30">
              <CardContent className="p-0">
                <Badge className="bg-accent/80 text-accent-foreground">Mid-Term</Badge>
                <p className="font-semibold mt-2 text-sm truncate">{keyEvents.mid.title}</p>
                <p className="text-xs text-muted-foreground mt-1">{formatDateRange(keyEvents.mid.start_date, keyEvents.mid.end_date)}</p>
              </CardContent>
            </Card>
          ) : (
            <Card className="p-3">
              <CardContent className="p-0">
                <Badge variant="outline">Mid-Term</Badge>
                <p className="text-sm text-muted-foreground mt-2">Add break dates</p>
              </CardContent>
            </Card>
          )}

          {keyEvents.exam ? (
            <Card className="p-3 border-destructive/30">
              <CardContent className="p-0">
                <Badge className="bg-destructive text-white">Exams</Badge>
                <p className="font-semibold mt-2 text-sm truncate">{keyEvents.exam.title}</p>
                <p className="text-xs text-muted-foreground mt-1">{formatDateRange(keyEvents.exam.start_date, keyEvents.exam.end_date)}</p>
              </CardContent>
            </Card>
          ) : (
            <Card className="p-3">
              <CardContent className="p-0">
                <Badge variant="outline">Exams</Badge>
                <p className="text-sm text-muted-foreground mt-2">Add exam dates</p>
              </CardContent>
            </Card>
          )}

          <Card className="p-3">
            <CardContent className="p-0">
              <Badge variant="outline">Holidays</Badge>
              <p className="font-semibold mt-2 text-sm">
                {keyEvents.holidays.length} holiday{keyEvents.holidays.length === 1 ? "" : "s"}
              </p>
              {keyEvents.holidays[0] ? (
                <p className="text-xs text-muted-foreground mt-1 truncate">
                  {keyEvents.holidays[0].title}: {formatDateRange(keyEvents.holidays[0].start_date, keyEvents.holidays[0].end_date)}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground mt-1">Add holiday periods</p>
              )}
            </CardContent>
          </Card>

          {keyEvents.end ? (
            <Card className="p-3">
              <CardContent className="p-0">
                <Badge variant="outline" className="border-primary/60 text-primary">
                  End
                </Badge>
                <p className="font-semibold mt-2 text-sm truncate">{keyEvents.end.title}</p>
                <p className="text-xs text-muted-foreground mt-1">{formatDateRange(keyEvents.end.start_date, keyEvents.end.end_date)}</p>
              </CardContent>
            </Card>
          ) : (
            <Card className="p-3">
              <CardContent className="p-0">
                <Badge variant="outline">End</Badge>
                <p className="text-sm text-muted-foreground mt-2">Add end-of-term date</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Month grid (desktop/tablet) */}
        <div className="hidden md:block">
          <div className="grid grid-cols-7 gap-2">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="text-[11px] text-muted-foreground font-medium text-center">
                {d}
              </div>
            ))}

            {monthDays.map((day) => {
              const inMonth = isSameMonth(day, viewMonth);
              const dayNum = format(day, "d");
              const dayEventsList = dayEvents(day);
              const badgeDots = dayEventsList.slice(0, 4);

              const isToday = format(day, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");

              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "min-h-[86px] rounded-lg border p-2 bg-card/30",
                    inMonth ? "border-border" : "border-border/50 text-muted-foreground/80 bg-muted/20",
                    isToday && "ring-2 ring-primary/40 border-primary/50",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn("text-sm font-medium", inMonth ? "text-foreground" : "text-muted-foreground")}>
                      {dayNum}
                    </span>
                    {dayEventsList.length > 0 && (
                      <span className="text-[10px] text-muted-foreground">
                        {dayEventsList.length > 9 ? "9+" : dayEventsList.length}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1">
                    {badgeDots.map((ev) => {
                      const badge = eventTypeToBadge(ev.event_type);
                      return (
                        <span
                          key={ev.id}
                          className={cn(
                            "inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] border",
                            badge.className,
                          )}
                          title={ev.title}
                        >
                          {ev.event_type === "mid_term_break" ? "Mid" : ev.event_type === "term_start" ? "Start" : ev.event_type === "end_of_term" ? "End" : ev.event_type === "exam" ? "Exams" : ev.event_type === "holiday" ? "Holiday" : "Event"}
                        </span>
                      );
                    })}
                  </div>

                  {dayEventsList.length > 4 && (
                    <div className="mt-2 text-[10px] text-muted-foreground">
                      +{dayEventsList.length - 4} more
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Event list (mobile) */}
        <div className="md:hidden space-y-3">
          {sortedEvents.length === 0 ? (
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <CalendarDays className="h-6 w-6 text-muted-foreground" />
                  <div>
                    <p className="font-medium">No events yet</p>
                    <p className="text-sm text-muted-foreground mt-1">Add term start, breaks, exams, holidays, and more.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            sortedEvents.map((e) => {
              const badge = eventTypeToBadge(e.event_type);
              return (
                <Card key={e.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge variant={badge.variant} className={badge.className}>
                            {EVENT_TYPES.find((t) => t.value === e.event_type)?.label ?? "Event"}
                          </Badge>
                          <span className="text-xs text-muted-foreground truncate">{e.title}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{formatDateRange(e.start_date, e.end_date)}</span>
                        </div>
                        {e.notes ? (
                          <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{e.notes}</p>
                        ) : null}
                      </div>

                      <div className="flex gap-1.5 shrink-0">
                        <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => loadFormForEdit(e)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="icon" variant="ghost" className="h-9 w-9">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete this event?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently remove “{e.title}” from the calendar.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="min-h-[44px]">Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                className="min-h-[44px]"
                                onClick={() => {
                                  (async () => {
                                    setSubmitting(true);
                                    setDeletingEventId(e.id);
                                    try {
                                      const supabase = createClient();
                                      const { error } = await supabase.from("term_events").delete().eq("id", e.id);
                                      if (error) throw error;
                                      router.refresh();
                                    } catch (err: any) {
                                      // Keep it simple for now: rely on refresh for UI consistency.
                                      setFormError(err?.message ?? "Unable to delete event.");
                                    } finally {
                                      setSubmitting(false);
                                      setDeletingEventId(null);
                                    }
                                  })();
                                }}
                                disabled={submitting}
                              >
                                {deletingEventId === e.id ? <Spinner className="mr-2" /> : null}
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Form + Events */}
      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-3">
            <span>{editingEventId ? "Edit Event" : "Add Event"}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => resetFormToCreate("custom", format(new Date(), "yyyy-MM-dd"))}
            >
              <Plus className="h-4 w-4" />
              New
            </Button>
          </CardTitle>
          <CardDescription>
            Create term activities and key dates. All changes are saved to this term.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FieldGroup>
              <Field>
                <FieldLabel>Event type *</FieldLabel>
                <Select value={eventType} onValueChange={setEventType}>
                  <SelectTrigger className="min-h-[44px]">
                    <SelectValue placeholder="Choose event type" />
                  </SelectTrigger>
                  <SelectContent>
                    {EVENT_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="title">Title *</FieldLabel>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Mid-term break"
                  className="min-h-[44px]"
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="startDate">Start date *</FieldLabel>
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="min-h-[44px]"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="endDate">End date</FieldLabel>
                  <Input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="min-h-[44px]"
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="notes">Notes</FieldLabel>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional notes for staff/admin"
                  rows={3}
                />
              </Field>

              {formError ? <p className="text-sm text-destructive">{formError}</p> : null}

              <Button type="submit" disabled={submitting} className="w-full min-h-[44px]">
                {submitting ? <Spinner className="mr-2" /> : null}
                {editingEventId ? "Save changes" : "Save event"}
              </Button>
            </FieldGroup>
          </form>

          <div className="mt-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold">Saved events</p>
              <Badge variant="secondary">{sortedEvents.length}</Badge>
            </div>

            {sortedEvents.length === 0 ? (
              <p className="text-sm text-muted-foreground mt-3">
                No events yet. Add one to see it on the calendar.
              </p>
            ) : (
              <div className="space-y-2 mt-3 max-h-[360px] overflow-y-auto pr-1">
                {sortedEvents.map((e) => {
                  const badge = eventTypeToBadge(e.event_type);
                  return (
                    <div key={e.id} className="flex items-start justify-between gap-3 p-3 rounded-lg border bg-card/30">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge variant={badge.variant} className={badge.className}>
                            {EVENT_TYPES.find((t) => t.value === e.event_type)?.label ?? "Event"}
                          </Badge>
                        </div>
                        <p className="text-sm font-medium mt-2 truncate">{e.title}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDateRange(e.start_date, e.end_date)}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => loadFormForEdit(e)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="icon" variant="ghost" className="h-9 w-9">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete this event?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently remove “{e.title}” from the calendar.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="min-h-[44px]">Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                className="min-h-[44px] bg-destructive text-white hover:bg-destructive/90"
                                onClick={() => {
                                  (async () => {
                                    setSubmitting(true);
                                    setDeletingEventId(e.id);
                                    try {
                                      const supabase = createClient();
                                      const { error } = await supabase.from("term_events").delete().eq("id", e.id);
                                      if (error) throw error;
                                      router.refresh();
                                      if (editingEventId === e.id) {
                                        resetFormToCreate("custom", format(new Date(), "yyyy-MM-dd"));
                                      }
                                    } catch (err: any) {
                                      setFormError(err?.message ?? "Unable to delete event.");
                                    } finally {
                                      setSubmitting(false);
                                      setDeletingEventId(null);
                                    }
                                  })();
                                }}
                                disabled={submitting}
                              >
                                {deletingEventId === e.id ? <Spinner className="mr-2" /> : null}
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-5 text-xs text-muted-foreground">
              Tip: You can mark important periods by using event types like <b>Term Start</b>, <b>Mid-Term Break</b>, <b>Exams</b>, and <b>End Of Term</b>.
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

