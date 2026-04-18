"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getActiveTermId } from "@/lib/session/get-active-term-id";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";

interface AddPaymentFormProps {
  studentId: string;
}

export function AddPaymentForm({ studentId }: AddPaymentFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState<string | null>(null);
  const studentPaymentref = useRef<HTMLFormElement | null>(null);
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const amount = parseFloat(formData.get("amount") as string);
    const paymentDate = formData.get("paymentDate") as string;
    const notes = formData.get("notes") as string;

    if (!amount || amount <= 0) {
      setError("Please enter a valid amount");
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const termId = getActiveTermId();
    if (!termId) {
      setError("Please select a term first.");
      setLoading(false);
      return;
    }

    // Insert payment record
    const { error: paymentError } = await supabase.from("payments").insert({
      student_id: studentId,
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
      .eq("id", studentId)
      .eq("term_id", termId)
      .single();

    if (student) {
      await supabase
        .from("students")
        .update({
          outstanding_balance: student.outstanding_balance - amount,
        })
        .eq("id", studentId)
        .eq("term_id", termId);
    }

    // e.currentTarget.reset()
    setLoading(false);
    if (!loading) {
      studentPaymentref.current?.reset();
      setSuccess("Payment added successfully");
    }
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} ref={studentPaymentref}>
      <FieldGroup>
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

        {success && <p className="text-sm text-green-700">{success}</p>}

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
