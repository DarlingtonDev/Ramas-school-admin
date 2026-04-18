import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveSessionAndTerm } from "@/lib/session/active-term";
import { Button } from "@/components/ui/button";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function StudentInvoicePage({ params }: Props) {
  const { id } = await params;
  const { termId } = await getActiveSessionAndTerm();
  if (!termId) notFound();

  const supabase = await createClient();
  const [{ data: student }, { data: bills }] = await Promise.all([
    supabase
      .from("students")
      .select("id, name, student_id, class:classes(name), total_fee, outstanding_balance")
      .eq("id", id)
      .eq("term_id", termId)
      .single(),
    supabase
      .from("student_bills")
      .select("id, name, amount")
      .eq("student_id", id)
      .eq("term_id", termId)
      .order("created_at", { ascending: true }),
  ]);

  if (!student) notFound();

  const total = bills?.reduce((sum, b) => sum + Number(b.amount || 0), 0) || student.total_fee || 0;
  const paid = total - (student.outstanding_balance || 0);

  return (
    <div className="min-h-screen bg-background px-4 py-6">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between print:hidden">
          <Button variant="outline" asChild>
            <Link href={`/students/${id}`}>Back</Link>
          </Button>
          <p className="text-xs text-muted-foreground">Use browser print (Ctrl/Cmd + P)</p>
        </div>

        <div className="border rounded-xl bg-card p-6">
          <div className="flex items-center justify-between border-b pb-4">
            <div className="flex items-center gap-3">
              <img src="/ramas.jpeg" alt="Ramas logo" className="w-14 h-14 rounded-md object-cover" />
              <div>
                <p className="text-xs text-muted-foreground">Student Bill Invoice</p>
                <h1 className="text-xl font-bold">The Ramas Private School</h1>
              </div>
            </div>
            <div className="text-right text-sm">
              <p className="font-medium">{student.name}</p>
              <p className="text-muted-foreground">ID: {student.student_id}</p>
              <p className="text-muted-foreground">{(student.class as any)?.name || "No class"}</p>
            </div>
          </div>

          <table className="w-full mt-5 text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Bill Item</th>
                <th className="text-right py-2">Amount</th>
              </tr>
            </thead>
            <tbody>
              {(bills || []).map((b) => (
                <tr key={b.id} className="border-b last:border-0">
                  <td className="py-2">{b.name}</td>
                  <td className="py-2 text-right">
                    {new Intl.NumberFormat("en-NG", {
                      style: "currency",
                      currency: "NGN",
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }).format(Number(b.amount || 0))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-6 space-y-1 text-sm">
            <div className="flex justify-between">
              <span>Total Bill</span>
              <span className="font-semibold">
                {new Intl.NumberFormat("en-NG", {
                  style: "currency",
                  currency: "NGN",
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }).format(total)}
              </span>
            </div>
            <div className="flex justify-between text-green-700">
              <span>Paid</span>
              <span>
                {new Intl.NumberFormat("en-NG", {
                  style: "currency",
                  currency: "NGN",
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }).format(paid)}
              </span>
            </div>
            <div className="flex justify-between text-destructive font-semibold">
              <span>Outstanding</span>
              <span>
                {new Intl.NumberFormat("en-NG", {
                  style: "currency",
                  currency: "NGN",
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }).format(student.outstanding_balance || 0)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

