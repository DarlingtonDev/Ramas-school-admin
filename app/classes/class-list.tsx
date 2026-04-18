"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Class } from "@/lib/types";
import { getActiveTermId } from "@/lib/session/get-active-term-id";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Pencil, Trash2, Check, X, GraduationCap } from "lucide-react";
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

interface ClassListProps {
  classes: Class[];
  billLinks: Array<{
    class_id: string;
    fee_item_id: string;
    fee_item?: { amount?: number | null } | null;
  }>;
}

export function ClassList({ classes, billLinks }: ClassListProps) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editUniformFee, setEditUniformFee] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  function startEdit(cls: Class) {
    setEditingId(cls.id);
    setEditName(cls.name);
    setEditPrice(cls.school_fee.toString());
    setEditUniformFee((cls.uniform_fee || 0).toString());
  }

  function getClassBillsTotal(classId: string) {
    return billLinks
      .filter((link) => link.class_id === classId)
      .reduce((sum, link) => sum + Number(link.fee_item?.amount || 0), 0);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName("");
    setEditPrice("");
    setEditUniformFee("");
  }

  async function saveEdit(id: string) {
    setSavingId(id);
    const supabase = createClient();
    const termId = getActiveTermId();
    if (!termId) {
      setSavingId(null);
      return;
    }
    try {
      await supabase
        .from("classes")
        .update({
          name: editName,
          school_fee: parseFloat(editPrice),
          uniform_fee: parseFloat(editUniformFee || "0"),
        })
        .eq("id", id)
        .eq("term_id", termId);
      cancelEdit();
      router.refresh();
    } finally {
      setSavingId(null);
    }
  }

  async function deleteClass(id: string) {
    setDeletingId(id);
    const supabase = createClient();
    const termId = getActiveTermId();
    if (!termId) {
      setDeletingId(null);
      return;
    }
    try {
      await supabase.from("classes").delete().eq("id", id).eq("term_id", termId);
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  if (classes.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <GraduationCap className="h-12 w-12 mx-auto mb-3 opacity-50" />
        <p>No classes configured yet</p>
        <p className="text-sm mt-1">Add your first class using the form</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr>
            <th className="text-left px-3 py-2">Class</th>
            <th className="text-left px-3 py-2">School Fee</th>
            <th className="text-left px-3 py-2">Uniform Fee</th>
            <th className="text-left px-3 py-2">Bills Total</th>
            <th className="text-right px-3 py-2">Total</th>
            <th className="text-right px-3 py-2">Actions</th>
          </tr>
        </thead>
        <tbody>
          {classes.map((cls) => (
            <tr key={cls.id} className="border-t">
              {editingId === cls.id ? (
                <>
                  <td className="px-3 py-2">
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="min-h-[40px]"
                      placeholder="Class name"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      value={editPrice}
                      onChange={(e) => setEditPrice(e.target.value)}
                      type="number"
                      className="min-h-[40px]"
                      placeholder="School fee"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      value={editUniformFee}
                      onChange={(e) => setEditUniformFee(e.target.value)}
                      type="number"
                      className="min-h-[40px]"
                      placeholder="Uniform fee"
                    />
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {formatCurrency(getClassBillsTotal(cls.id))}
                  </td>
                  <td className="px-3 py-2 text-right font-medium">
                    {formatCurrency((parseFloat(editPrice || "0") || 0) + getClassBillsTotal(cls.id))}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => saveEdit(cls.id)}
                        className="h-9 w-9 text-accent"
                        disabled={savingId === cls.id}
                      >
                        {savingId === cls.id ? <Spinner className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={cancelEdit}
                        className="h-9 w-9"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </>
              ) : (
                <>
                  <td className="px-3 py-2 font-medium">{cls.name}</td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {formatCurrency(cls.school_fee || 0)}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {formatCurrency(cls.uniform_fee || 0)}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {formatCurrency(getClassBillsTotal(cls.id))}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold">
                    {formatCurrency((cls.school_fee || 0) + getClassBillsTotal(cls.id))}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => startEdit(cls)}
                        className="h-9 w-9"
                        disabled={deletingId === cls.id}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-9 w-9 text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete class?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete the class "{cls.name}".
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="min-h-[44px]">
                              Cancel
                            </AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteClass(cls.id)}
                              className="min-h-[44px] bg-destructive text-white hover:bg-destructive/90"
                              disabled={deletingId === cls.id}
                            >
                              {deletingId === cls.id ? <Spinner className="mr-2" /> : null}
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
