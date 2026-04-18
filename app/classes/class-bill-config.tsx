"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getActiveTermId } from "@/lib/session/get-active-term-id";
import { useRouter } from "next/navigation";
import type { Class } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";

type FeeItem = {
  id: string;
  name: string;
  amount: number;
  is_new_intake_only: boolean;
};

type ClassFeeLink = {
  class_id: string;
  fee_item_id: string;
};

export function ClassBillConfig({
  classes,
  feeItems,
  links,
}: {
  classes: Class[];
  feeItems: FeeItem[];
  links: ClassFeeLink[];
}) {
  const router = useRouter();
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id ?? "");
  const [selectedIds, setSelectedIds] = useState<string[]>(
    links.filter((l) => l.class_id === classes[0]?.id).map((l) => l.fee_item_id),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedClassLinks = useMemo(
    () => links.filter((l) => l.class_id === selectedClassId).map((l) => l.fee_item_id),
    [links, selectedClassId],
  );

  function onClassChange(classId: string) {
    setSelectedClassId(classId);
    setSelectedIds(links.filter((l) => l.class_id === classId).map((l) => l.fee_item_id));
  }

  function toggleBill(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function save() {
    setError(null);
    const termId = getActiveTermId();
    if (!termId || !selectedClassId) return setError("Please select a term and class.");
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: delErr } = await supabase
        .from("class_fee_items")
        .delete()
        .eq("term_id", termId)
        .eq("class_id", selectedClassId);
      if (delErr) return setError(delErr.message);

      if (selectedIds.length > 0) {
        const { error: insErr } = await supabase.from("class_fee_items").insert(
          selectedIds.map((feeItemId) => ({
            term_id: termId,
            class_id: selectedClassId,
            fee_item_id: feeItemId,
          })),
        );
        if (insErr) return setError(insErr.message);
      }

      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Class Bills</CardTitle>
        <CardDescription>Select which bills apply to each class.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Select value={selectedClassId} onValueChange={onClassChange}>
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

        <div className="space-y-2">
          {feeItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">No bills created yet. Go to Bills page first.</p>
          ) : (
            feeItems.map((item) => {
              const checked = selectedIds.includes(item.id);
              return (
                <label key={item.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleBill(item.id)}
                    />
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Intl.NumberFormat("en-NG", {
                          style: "currency",
                          currency: "NGN",
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        }).format(item.amount)}
                      </p>
                    </div>
                  </div>
                  {item.is_new_intake_only ? <Badge>New Intake Only</Badge> : <Badge variant="secondary">General</Badge>}
                </label>
              );
            })
          )}
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <Button onClick={save} disabled={loading} className="min-h-[44px]">
          {loading ? <Spinner className="mr-2" /> : null}
          Save Class Bills
        </Button>
      </CardContent>
    </Card>
  );
}

