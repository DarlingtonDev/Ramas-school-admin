"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getActiveTermId } from "@/lib/session/get-active-term-id";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Card, CardContent } from "@/components/ui/card";

interface Student {
  id: string;
  name: string;
  student_id: string;
  outstanding_balance: number;
}

interface QuickPaymentFormProps {
  students: Student[];
}

export function QuickPaymentForm({ students }: QuickPaymentFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  const selectedStudent = students.find((s) => s.id === selectedStudentId);
  const payRef = useRef<HTMLFormElement | null>(null);
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  // Filter students based on search
  const filteredStudents = students.filter(
    (student) =>
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.student_id.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const amount = parseFloat(formData.get("amount") as string);
    const paymentDate = formData.get("paymentDate") as string;
    const notes = formData.get("notes") as string;

    if (!selectedStudentId) {
      setError("Please select a student");
      setLoading(false);
      return;
    }

    if (!amount || amount <= 0) {
      setError("Please enter a valid amount");
      setLoading(false);
      return;
    }

    const termId = getActiveTermId();
    if (!termId) {
      setError("Please select a term first.");
      setLoading(false);
      return;
    }

    const supabase = createClient();

    // Insert payment
    const { error: paymentError } = await supabase.from("payments").insert({
      student_id: selectedStudentId,
      amount,
      payment_date: paymentDate || new Date().toISOString().split("T")[0],
      notes: notes || null,
      term_id: termId,
    });

    if (paymentError) {
      setError(paymentError.message);
      setLoading(false);
      return;
    }

    // Update student balance
    const { data: student } = await supabase
      .from("students")
      .select("outstanding_balance")
      .eq("id", selectedStudentId)
      .eq("term_id", termId)
      .single();

    if (student) {
      await supabase
        .from("students")
        .update({
          outstanding_balance: student.outstanding_balance - amount,
        })
        .eq("id", selectedStudentId)
        .eq("term_id", termId);
    }

    // Reset form
    setLoading(false);
    // e.currentTarget.reset()
    if (!loading) {
      payRef.current?.reset();
      setSelectedStudentId("");
      setSearchQuery("");
    }

    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} ref={payRef}>
      <FieldGroup>
        {/* Student Selection */}
        <Field>
          <FieldLabel>Select Student *</FieldLabel>
          <Select
            value={selectedStudentId}
            onValueChange={setSelectedStudentId}
          >
            <SelectTrigger className="min-h-[44px]">
              <SelectValue placeholder="Choose a student" />
            </SelectTrigger>
            <SelectContent>
              <div className="p-2">
                <Input
                  placeholder="Search students..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="min-h-[44px]"
                />
              </div>
              {filteredStudents.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground text-sm">
                  No students found
                </div>
              ) : (
                filteredStudents.slice(0, 10).map((student) => (
                  <SelectItem key={student.id} value={student.id}>
                    <div className="flex flex-col">
                      <span>{student.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ID: {student.student_id} • Due:{" "}
                        {formatCurrency(student.outstanding_balance)}
                      </span>
                    </div>
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </Field>

        {/* Show selected student info */}
        {selectedStudent && (
          <Card className="bg-secondary/50">
            <CardContent className="p-3">
              <p className="text-sm text-muted-foreground">
                Outstanding Balance
              </p>
              <p className="text-xl font-bold text-destructive">
                {formatCurrency(selectedStudent.outstanding_balance)}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Amount */}
        <Field>
          <FieldLabel htmlFor="amount">Amount (NGN) *</FieldLabel>
          <Input
            id="amount"
            name="amount"
            type="number"
            min="0"
            step="0.01"
            placeholder="Enter amount"
            required
            className="min-h-[44px]"
          />
        </Field>

        {/* Date */}
        <Field>
          <FieldLabel htmlFor="paymentDate">Payment Date</FieldLabel>
          <Input
            id="paymentDate"
            name="paymentDate"
            type="date"
            defaultValue={new Date().toISOString().split("T")[0]}
            className="min-h-[44px]"
          />
        </Field>

        {/* Notes */}
        <Field>
          <FieldLabel htmlFor="notes">Notes</FieldLabel>
          <Textarea
            id="notes"
            name="notes"
            placeholder="Optional notes..."
            rows={2}
          />
        </Field>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button
          type="submit"
          disabled={loading}
          className="w-full min-h-[44px]"
        >
          {loading && <Spinner className="mr-2" />}
          Record Payment
        </Button>
      </FieldGroup>
    </form>
  );
}
