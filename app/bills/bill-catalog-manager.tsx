"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getActiveTermId } from "@/lib/session/get-active-term-id";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Plus, ReceiptText } from "lucide-react";

type FeeItem = {
  id: string;
  name: string;
  amount: number;
  is_new_intake_only: boolean;
};

export function BillCatalogManager({ bills }: { bills: FeeItem[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [newIntakeOnly, setNewIntakeOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const termId = getActiveTermId();
    if (!termId) return setError("Please select a term first.");
    if (!name.trim() || !amount) return setError("Bill name and amount are required.");

    const parsedAmount = parseFloat(amount);
    if (Number.isNaN(parsedAmount) || parsedAmount < 0) {
      return setError("Enter a valid amount.");
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: insertError } = await supabase.from("fee_items").insert({
        term_id: termId,
        name: name.trim(),
        amount: parsedAmount,
        is_new_intake_only: newIntakeOnly,
      });
      if (insertError) return setError(insertError.message);
      setName("");
      setAmount("");
      setNewIntakeOnly(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    setDeletingId(id);
    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase.from("fee_items").delete().eq("id", id);
      if (deleteError) return setError(deleteError.message);
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ReceiptText className="h-4 w-4" />
            Add Bill Item
          </CardTitle>
          <CardDescription>Create reusable bill items for this term.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="name">Bill Name</FieldLabel>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., First Aid Kit"
                  className="min-h-[44px]"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="amount">Amount (NGN)</FieldLabel>
                <Input
                  id="amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="min-h-[44px]"
                />
              </Field>

              <label className="text-sm flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={newIntakeOnly}
                  onChange={(e) => setNewIntakeOnly(e.target.checked)}
                />
                New intake only
              </label>

              {error ? <p className="text-sm text-destructive">{error}</p> : null}

              <Button className="w-full min-h-[44px]" disabled={loading}>
                {loading ? <Spinner className="mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                Save Bill
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Bill Items</CardTitle>
          <CardDescription>These are selectable in class configuration.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {bills.length === 0 ? (
            <p className="text-sm text-muted-foreground">No bills yet.</p>
          ) : (
            bills.map((bill) => (
              <div key={bill.id} className="rounded-lg border p-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{bill.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Intl.NumberFormat("en-NG", {
                      style: "currency",
                      currency: "NGN",
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }).format(bill.amount)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {bill.is_new_intake_only ? <Badge>New Intake Only</Badge> : <Badge variant="secondary">General</Badge>}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(bill.id)}
                    disabled={loading || deletingId === bill.id}
                  >
                    {deletingId === bill.id ? <Spinner className="mr-2" /> : null}
                    Remove
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

