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
  const [name, setName] = useState(student.name);
  const [guardianName, setGuardianName] = useState(student.guardian_name || "");
  const [guardianPhone, setGuardianPhone] = useState(student.guardian_phone || "");
  const [stateOfOrigin, setStateOfOrigin] = useState(student.state_of_origin || "");
  const [localGovernment, setLocalGovernment] = useState(student.local_government || "");
  const [disabilityNotes, setDisabilityNotes] = useState(student.disability_notes || "");

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  async function handleSave() {
    const supabase = createClient();
    const termId = getActiveTermId();
    if (!termId) return;

    const { error } = await supabase
      .from("students")
      .update({
        name,
        guardian_name: guardianName || null,
        guardian_phone: guardianPhone || null,
        state_of_origin: stateOfOrigin || null,
        local_government: localGovernment || null,
        disability_notes: disabilityNotes || null,
      })
      .eq("id", student.id)
      .eq("term_id", termId);
    console.log(error);
    setEditing(false);
    router.refresh();
  }

  async function handleDelete() {
    const supabase = createClient();
    const termId = getActiveTermId();
    if (!termId) return;
    await supabase
      .from("students")
      .delete()
      .eq("id", student.id)
      .eq("term_id", termId);
    router.push("/students");
    router.refresh();
  }

  function cancelEdit() {
    setName(student.name);
    setGuardianName(student.guardian_name || "");
    setGuardianPhone(student.guardian_phone || "");
    setStateOfOrigin(student.state_of_origin || "");
    setLocalGovernment(student.local_government || "");
    setDisabilityNotes(student.disability_notes || "");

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
                  <Button onClick={handleSave} className="min-h-[44px]">
                    <Check className="h-4 w-4 mr-2" />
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
                    >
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
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Student Information</p>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Student Name</label>
                {editing ? <Input value={name} onChange={(e) => setName(e.target.value)} className="min-h-[44px]" /> : <p className="font-medium">{student.name}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Class</label>
                <p className="font-medium">{student.class?.name || "No class"}</p>
                <p className="text-xs text-muted-foreground">Class cannot be changed here.</p>
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">State of Origin</label>
                {editing ? <Input value={stateOfOrigin} onChange={(e) => setStateOfOrigin(e.target.value)} className="min-h-[44px]" /> : <p>{student.state_of_origin || "Not set"}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Local Government</label>
                {editing ? <Input value={localGovernment} onChange={(e) => setLocalGovernment(e.target.value)} className="min-h-[44px]" /> : <p>{student.local_government || "Not set"}</p>}
              </div>
            </div>

            <div className="rounded-xl border p-4 space-y-3">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Guardian Information</p>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Guardian Name</label>
                {editing ? <Input value={guardianName} onChange={(e) => setGuardianName(e.target.value)} className="min-h-[44px]" /> : <p>{student.guardian_name || "Not set"}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Guardian Phone</label>
                {editing ? <Input value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} className="min-h-[44px]" /> : <p>{student.guardian_phone || "Not set"}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Disability Notes</label>
                {editing ? <Input value={disabilityNotes} onChange={(e) => setDisabilityNotes(e.target.value)} className="min-h-[44px]" /> : <p>{student.disability_notes || "None"}</p>}
              </div>
              {student.guardian_passport_url ? (
                <img src={student.guardian_passport_url} alt="Guardian passport" className="w-16 h-16 rounded-lg object-cover border" />
              ) : null}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
