"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getActiveTermId } from "@/lib/session/get-active-term-id";
import type { Student, Class } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";
import { Users, Pencil, Check, X, Trash2 } from "lucide-react";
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

interface StudentDetailsProps {
  student: Student;
  classes: Class[]; // kept for compatibility with parent props
}

export function StudentDetails({ student, classes }: StudentDetailsProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    surname: student.surname || "",
    first_name: student.first_name || "",
    middle_name: student.middle_name || "",
    date_of_birth: student.date_of_birth || "",
    age: student.age?.toString() || "",
    sex: student.sex || "",
    religion: student.religion || "",
    state_of_origin: student.state_of_origin || "",
    local_government: student.local_government || "",
    town: student.town || "",
    last_school_attended: student.last_school_attended || "",
    reason_for_leaving: student.reason_for_leaving || "",
    disability_notes: student.disability_notes || "",
    father_name: student.father_name || "",
    father_phone: student.father_phone || "",
    father_occupation: student.father_occupation || "",
    father_office_address: student.father_office_address || "",
    mother_name: student.mother_name || "",
    mother_phone: student.mother_phone || "",
    mother_occupation: student.mother_occupation || "",
    mother_office_address: student.mother_office_address || "",
    residential_address: student.residential_address || "",
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  function calculateAgeFromDob(dob: string): number | null {
    if (!dob) return null;
    const birth = new Date(dob);
    if (Number.isNaN(birth.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const hasNotHadBirthdayThisYear =
      today.getMonth() < birth.getMonth() ||
      (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
    if (hasNotHadBirthdayThisYear) age -= 1;
    return age < 0 ? null : age;
  }

  function updateField<K extends keyof typeof form>(key: K, value: string) {
    const next = { ...form, [key]: value };
    if (key === "date_of_birth") {
      const computed = calculateAgeFromDob(value);
      next.age = computed === null ? "" : String(computed);
    }
    if (key === "surname" || key === "first_name" || key === "middle_name") {
      // no-op: full name is rebuilt on save using these fields
    }
    setForm(next);
  }

  async function handleSave() {
    setSaving(true);
    const supabase = createClient();
    const termId = getActiveTermId();
    if (!termId) {
      setSaving(false);
      return;
    }

    const rebuiltName = [form.surname, form.first_name, form.middle_name]
      .map((v) => v.trim())
      .filter(Boolean)
      .join(" ");

    const { error } = await supabase
      .from("students")
      .update({
        name: rebuiltName || student.name,
        surname: form.surname || null,
        first_name: form.first_name || null,
        middle_name: form.middle_name || null,
        date_of_birth: form.date_of_birth || null,
        age: form.age ? Number(form.age) : null,
        sex: form.sex || null,
        religion: form.religion || null,
        state_of_origin: form.state_of_origin || null,
        local_government: form.local_government || null,
        town: form.town || null,
        last_school_attended: form.last_school_attended || null,
        reason_for_leaving: form.reason_for_leaving || null,
        disability_notes: form.disability_notes || null,
        father_name: form.father_name || null,
        father_phone: form.father_phone || null,
        father_occupation: form.father_occupation || null,
        father_office_address: form.father_office_address || null,
        mother_name: form.mother_name || null,
        mother_phone: form.mother_phone || null,
        mother_occupation: form.mother_occupation || null,
        mother_office_address: form.mother_office_address || null,
        residential_address: form.residential_address || null,
      })
      .eq("id", student.id)
      .eq("term_id", termId);
    if (!error) {
      setEditing(false);
      router.refresh();
    }
    setSaving(false);
  }

  async function handleDelete() {
    setDeleting(true);
    const supabase = createClient();
    const termId = getActiveTermId();
    if (!termId) {
      setDeleting(false);
      return;
    }
    try {
      await supabase
        .from("students")
        .delete()
        .eq("id", student.id)
        .eq("term_id", termId);
      router.push("/students");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  function cancelEdit() {
    setForm({
      surname: student.surname || "",
      first_name: student.first_name || "",
      middle_name: student.middle_name || "",
      date_of_birth: student.date_of_birth || "",
      age: student.age?.toString() || "",
      sex: student.sex || "",
      religion: student.religion || "",
      state_of_origin: student.state_of_origin || "",
      local_government: student.local_government || "",
      town: student.town || "",
      last_school_attended: student.last_school_attended || "",
      reason_for_leaving: student.reason_for_leaving || "",
      disability_notes: student.disability_notes || "",
      father_name: student.father_name || "",
      father_phone: student.father_phone || "",
      father_occupation: student.father_occupation || "",
      father_office_address: student.father_office_address || "",
      mother_name: student.mother_name || "",
      mother_phone: student.mother_phone || "",
      mother_occupation: student.mother_occupation || "",
      mother_office_address: student.mother_office_address || "",
      residential_address: student.residential_address || "",
    });
    setEditing(false);
  }

  return (
    <Card className="border-primary/20 shadow-sm">
      <CardContent className="p-0">
        <div className="p-6 bg-gradient-to-r from-primary/10 via-accent/5 to-background border-b">
          <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-2xl bg-muted flex items-center justify-center overflow-hidden shrink-0">
                {student.image_url ? (
                  <img src={student.image_url} alt={student.name} className="w-full h-full object-cover" />
                ) : (
                  <Users className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold">{student.name}</h1>
                <p className="text-sm text-muted-foreground">
                  Class: {student.class?.name || "No class"} • ID: {student.student_id}
                </p>
                <div className="flex gap-2 mt-2">
                  {(student.student_type === "new_intake" || student.is_new_intake) && <Badge>New Intake</Badge>}
                  {student.student_type === "returning" && <Badge variant="secondary">Returning</Badge>}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" asChild className="min-h-[44px]">
                <Link href={`/students/${student.id}/invoice`}>Print Bill</Link>
              </Button>
              {!editing ? (
                <Button variant="outline" onClick={() => setEditing(true)} className="min-h-[44px]">
                  <Pencil className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              ) : (
                <>
                  <Button onClick={handleSave} className="min-h-[44px]" disabled={saving}>
                    {saving ? <Spinner className="mr-2" /> : <Check className="h-4 w-4 mr-2" />}
                    Save
                  </Button>
                  <Button variant="outline" onClick={cancelEdit} className="min-h-[44px]">
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </Button>
                </>
              )}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="icon" className="h-11 w-11 text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete student?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete {student.name} and all their payment records.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="min-h-[44px]">Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      className="min-h-[44px] bg-destructive text-white hover:bg-destructive/90"
                      disabled={deleting}
                    >
                      {deleting ? <Spinner className="mr-2" /> : null}
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-xl bg-secondary/40 p-4">
              <p className="text-xs text-muted-foreground">Total Fee</p>
              <p className="text-lg font-semibold">{formatCurrency(student.total_fee)}</p>
            </div>
            <div className="rounded-xl bg-secondary/40 p-4">
              <p className="text-xs text-muted-foreground">Paid</p>
              <p className="text-lg font-semibold text-green-700">
                {formatCurrency(student.total_fee - student.outstanding_balance)}
              </p>
            </div>
            <div className="rounded-xl bg-secondary/40 p-4">
              <p className="text-xs text-muted-foreground">Outstanding</p>
              <p className="text-lg font-semibold text-destructive">
                {formatCurrency(student.outstanding_balance)}
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-xl border p-4 space-y-3">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Student Bio Data</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground">Surname</label>
                  {editing ? <Input value={form.surname} onChange={(e) => updateField("surname", e.target.value)} className="min-h-[44px]" /> : <p>{student.surname || "-"}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground">First Name</label>
                  {editing ? <Input value={form.first_name} onChange={(e) => updateField("first_name", e.target.value)} className="min-h-[44px]" /> : <p>{student.first_name || "-"}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground">Middle Name</label>
                  {editing ? <Input value={form.middle_name} onChange={(e) => updateField("middle_name", e.target.value)} className="min-h-[44px]" /> : <p>{student.middle_name || "-"}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Full Name</label>
                <p className="font-medium">{student.name}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground">Date of Birth</label>
                  {editing ? <Input type="date" value={form.date_of_birth || ""} onChange={(e) => updateField("date_of_birth", e.target.value)} className="min-h-[44px]" /> : <p>{student.date_of_birth || "-"}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground">Age</label>
                  {editing ? <Input value={form.age} readOnly className="min-h-[44px] bg-muted" /> : <p>{student.age ?? "-"}</p>}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground">Sex</label>
                  {editing ? <Input value={form.sex} onChange={(e) => updateField("sex", e.target.value)} className="min-h-[44px]" /> : <p>{student.sex || "-"}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground">Religion</label>
                  {editing ? <Input value={form.religion} onChange={(e) => updateField("religion", e.target.value)} className="min-h-[44px]" /> : <p>{student.religion || "-"}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Class</label>
                <p className="font-medium">{student.class?.name || "No class"}</p>
              </div>
            </div>

            <div className="rounded-xl border p-4 space-y-3">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Origin / School / Parent Details</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground">State of Origin</label>
                  {editing ? <Input value={form.state_of_origin} onChange={(e) => updateField("state_of_origin", e.target.value)} className="min-h-[44px]" /> : <p>{student.state_of_origin || "-"}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground">LGA</label>
                  {editing ? <Input value={form.local_government} onChange={(e) => updateField("local_government", e.target.value)} className="min-h-[44px]" /> : <p>{student.local_government || "-"}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Town</label>
                {editing ? <Input value={form.town} onChange={(e) => updateField("town", e.target.value)} className="min-h-[44px]" /> : <p>{student.town || "-"}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Last School Attended</label>
                {editing ? <Input value={form.last_school_attended} onChange={(e) => updateField("last_school_attended", e.target.value)} className="min-h-[44px]" /> : <p>{student.last_school_attended || "-"}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Reason for Leaving Previous School</label>
                {editing ? <Textarea value={form.reason_for_leaving} onChange={(e) => updateField("reason_for_leaving", e.target.value)} rows={2} /> : <p>{student.reason_for_leaving || "-"}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Disability Notes</label>
                {editing ? <Textarea value={form.disability_notes} onChange={(e) => updateField("disability_notes", e.target.value)} rows={2} /> : <p>{student.disability_notes || "None"}</p>}
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-xl border p-4 space-y-3">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Father Details</p>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Name</label>
                {editing ? <Input value={form.father_name} onChange={(e) => updateField("father_name", e.target.value)} className="min-h-[44px]" /> : <p>{student.father_name || "-"}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Phone</label>
                {editing ? <Input value={form.father_phone} onChange={(e) => updateField("father_phone", e.target.value)} className="min-h-[44px]" /> : <p>{student.father_phone || "-"}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Occupation</label>
                {editing ? <Input value={form.father_occupation} onChange={(e) => updateField("father_occupation", e.target.value)} className="min-h-[44px]" /> : <p>{student.father_occupation || "-"}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Office/Business Address</label>
                {editing ? <Textarea value={form.father_office_address} onChange={(e) => updateField("father_office_address", e.target.value)} rows={2} /> : <p>{student.father_office_address || "-"}</p>}
              </div>
            </div>
            <div className="rounded-xl border p-4 space-y-3">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Mother Details</p>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Name</label>
                {editing ? <Input value={form.mother_name} onChange={(e) => updateField("mother_name", e.target.value)} className="min-h-[44px]" /> : <p>{student.mother_name || "-"}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Phone</label>
                {editing ? <Input value={form.mother_phone} onChange={(e) => updateField("mother_phone", e.target.value)} className="min-h-[44px]" /> : <p>{student.mother_phone || "-"}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Occupation</label>
                {editing ? <Input value={form.mother_occupation} onChange={(e) => updateField("mother_occupation", e.target.value)} className="min-h-[44px]" /> : <p>{student.mother_occupation || "-"}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Office/Business Address</label>
                {editing ? <Textarea value={form.mother_office_address} onChange={(e) => updateField("mother_office_address", e.target.value)} rows={2} /> : <p>{student.mother_office_address || "-"}</p>}
              </div>
            </div>
          </div>

          <div className="rounded-xl border p-4 space-y-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Residential Address</p>
            {editing ? (
              <Textarea
                value={form.residential_address}
                onChange={(e) => updateField("residential_address", e.target.value)}
                rows={2}
              />
            ) : (
              <p>{student.residential_address || "-"}</p>
            )}
          </div>
          {classes.length === 0 ? null : (
            <p className="text-xs text-muted-foreground">Class updates are currently managed on registration flow.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
