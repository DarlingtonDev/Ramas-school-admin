"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getActiveTermId } from "@/lib/session/get-active-term-id";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";

type FeeItem = {
  id: string;
  name: string;
  amount: number;
  is_new_intake_only: boolean;
};

export function AddClassForm({ feeItems }: { feeItems: FeeItem[] }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [selectedBillIds, setSelectedBillIds] = useState<string[]>([]);
  const formRef = useRef<HTMLFormElement | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const school_fee = parseFloat(formData.get("school_fee") as string);
    const uniform_fee = parseFloat((formData.get("uniform_fee") as string) || "0");

    if (!name || isNaN(school_fee) || isNaN(uniform_fee)) {
      setError("Please fill in all required fields");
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
    const { data: createdClass, error: insertError } = await supabase
      .from("classes")
      .insert({
      name,
      school_fee,
      uniform_fee,
      term_id: termId,
      })
      .select("id")
      .single();

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    if (createdClass && selectedBillIds.length > 0) {
      const { error: linkError } = await supabase.from("class_fee_items").insert(
        selectedBillIds.map((feeItemId) => ({
          term_id: termId,
          class_id: createdClass.id,
          fee_item_id: feeItemId,
        })),
      );
      if (linkError) {
        setError(linkError.message);
        setLoading(false);
        return;
      }
    }

    // e.currentTarget?.reset?.();
    setLoading(false);
    if (!loading) {
      formRef.current?.reset();
      setSelectedBillIds([]);
      setSuccess("Class Registered");
    }
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} ref={formRef}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">Class Name *</FieldLabel>
          <Input
            id="name"
            name="name"
            placeholder="e.g., Primary 1"
            required
            className="min-h-[44px]"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="price">School Fee (NGN) *</FieldLabel>
          <Input
            id="price"
            name="school_fee"
            type="number"
            min="0"
            step="0.01"
            placeholder="e.g., 50000"
            required
            className="min-h-[44px]"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="uniform_fee">Uniform Fee (NGN)</FieldLabel>
          <Input
            id="uniform_fee"
            name="uniform_fee"
            type="number"
            min="0"
            step="0.01"
            placeholder="e.g., 7500"
            defaultValue="0"
            className="min-h-[44px]"
          />
        </Field>

        <Field>
          <FieldLabel>Bills for this class</FieldLabel>
          <div className="space-y-2 rounded-lg border p-3">
            {feeItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No bills yet. Create bills in the Bills page first.
              </p>
            ) : (
              feeItems.map((item) => (
                <label key={item.id} className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedBillIds.includes(item.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedBillIds((prev) => [...prev, item.id]);
                        } else {
                          setSelectedBillIds((prev) => prev.filter((x) => x !== item.id));
                        }
                      }}
                    />
                    <span>{item.name}</span>
                  </div>
                  <span className="text-muted-foreground">
                    {new Intl.NumberFormat("en-NG", {
                      style: "currency",
                      currency: "NGN",
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }).format(Number(item.amount || 0))}
                  </span>
                </label>
              ))
            )}
          </div>
        </Field>

        {error && <p className="text-sm text-destructive">{error}</p>}
        {success && <p className="text-sm text-green-500">{success}</p>}

        <Button
          type="submit"
          disabled={loading}
          className="w-full min-h-[44px]"
        >
          {loading && <Spinner className="mr-2" />}
          Add Class
        </Button>
      </FieldGroup>
    </form>
  );
}
