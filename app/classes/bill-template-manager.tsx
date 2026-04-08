"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getActiveTermId } from "@/lib/session/get-active-term-id";
import type { Class } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Plus, ReceiptText } from "lucide-react";

type BillTemplateRow = {
  id: string;
  class_id: string;
  student_type: "new_intake" | "returning";
  name: string;
  amount: number;
};

export function BillTemplateManager({
  classes,
  existing,
}: {
  classes: Class[];
  existing: BillTemplateRow[];
}) {
  const router = useRouter();
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id ?? "");
  const [studentType, setStudentType] = useState<"new_intake" | "returning">("new_intake");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [applyToAllClasses, setApplyToAllClasses] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scopedBills = useMemo(
    () =>
      existing.filter(
        (b) => b.class_id === selectedClassId && b.student_type === studentType,
      ),
    [existing, selectedClassId, studentType],
  );

  async function handleAddBill(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const termId = getActiveTermId();
    if (!termId) {
      setError("Please select a term first.");
      return;
    }
    if ((!selectedClassId && !applyToAllClasses) || !name.trim() || !amount) {
      setError("Class, bill name and amount are required.");
      return;
    }
    const parsedAmount = parseFloat(amount);
    if (Number.isNaN(parsedAmount) || parsedAmount < 0) {
      setError("Please enter a valid amount.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const targetClassIds = applyToAllClasses
        ? classes.map((c) => c.id)
        : [selectedClassId];
      const payload = targetClassIds.map((classId) => ({
        term_id: termId,
        class_id: classId,
        student_type: studentType,
        name: name.trim(),
        amount: parsedAmount,
      }));
      const { error: insertError } = await supabase.from("bill_templates").insert(payload);

      if (insertError) {
        setError(insertError.message);
        return;
      }

      setName("");
      setAmount("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    const supabase = createClient();
    const { error: deleteError } = await supabase.from("bill_templates").delete().eq("id", id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ReceiptText className="h-4 w-4" />
          Bill Templates
        </CardTitle>
        <CardDescription>
          Configure bill line items per class and student type (new or returning).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <form onSubmit={handleAddBill}>
          <FieldGroup>
            <Field>
              <FieldLabel>Class</FieldLabel>
              <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                <SelectTrigger className="min-h-[44px]">
                  <SelectValue placeholder="Select class" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={applyToAllClasses}
                onChange={(e) => setApplyToAllClasses(e.target.checked)}
              />
              Apply to all classes
            </label>

            <Field>
              <FieldLabel>Student Type</FieldLabel>
              <Select
                value={studentType}
                onValueChange={(v) => setStudentType(v as "new_intake" | "returning")}
              >
                <SelectTrigger className="min-h-[44px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new_intake">New Student</SelectItem>
                  <SelectItem value="returning">Returning Student</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="billName">Bill Name</FieldLabel>
                <Input
                  id="billName"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., First Aid Kit"
                  className="min-h-[44px]"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="billAmount">Amount (NGN)</FieldLabel>
                <Input
                  id="billAmount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g., 15000"
                  className="min-h-[44px]"
                />
              </Field>
            </div>

            {error ? <p className="text-sm text-destructive">{error}</p> : null}

            <Button type="submit" disabled={loading} className="min-h-[44px] w-full">
              {loading ? <Spinner className="mr-2" /> : <Plus className="mr-2 h-4 w-4" />}
              Add Bill Item
            </Button>
          </FieldGroup>
        </form>

        <div className="space-y-3">
          <p className="text-sm font-medium">Configured bills</p>
          {scopedBills.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No bill template for this class and student type yet.
            </p>
          ) : (
            scopedBills.map((bill) => (
              <div key={bill.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div>
                  <p className="font-medium">{bill.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Intl.NumberFormat("en-NG", {
                      style: "currency",
                      currency: "NGN",
                      minimumFractionDigits: 0,
                    }).format(bill.amount)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">
                    {bill.student_type === "new_intake" ? "New" : "Returning"}
                  </Badge>
                  <Button type="button" variant="ghost" size="sm" onClick={() => handleDelete(bill.id)}>
                    Remove
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

