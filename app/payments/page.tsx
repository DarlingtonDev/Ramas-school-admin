import { createClient } from "@/lib/supabase/server";
import { Navigation } from "@/components/navigation";
import { QuickPaymentForm } from "./quick-payment-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CreditCard, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getActiveSessionAndTerm } from "@/lib/session/active-term";

async function getRecentPayments(termId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("payments")
    .select("*, student:students(id, name, student_id, image_url)")
    .eq("term_id", termId)
    .order("created_at", { ascending: false })
    .limit(20);
  return data || [];
}

async function getStudents(termId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("students")
    .select("id, name, student_id, outstanding_balance")
    .eq("term_id", termId)
    .order("name");
  return data || [];
}

async function getPaymentStats(termId: string) {
  const supabase = await createClient();

  // Get today's payments
  const today = new Date().toISOString().split("T")[0];
  const { data: todayPayments } = await supabase
    .from("payments")
    .select("amount")
    .eq("term_id", termId)
    .gte("payment_date", today);

  const todayTotal = todayPayments?.reduce((sum, p) => sum + p.amount, 0) || 0;

  return { todayTotal };
}

export default async function PaymentsPage() {
  const { termId } = await getActiveSessionAndTerm();
  if (!termId) redirect("/select-session");

  const [payments, students, stats] = await Promise.all([
    getRecentPayments(termId),
    getStudents(termId),
    getPaymentStats(termId),
  ]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-NG", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col gap-6">
          <Card className="border-primary/20 bg-gradient-to-r from-primary/10 via-accent/5 to-background">
            <CardContent className="p-6">
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">Payments</h1>
              <p className="text-muted-foreground text-sm mt-1">
                Record and review payments.
              </p>
            </CardContent>
          </Card>

          {/* Stats */}
          <div className="grid grid-cols-1 gap-4">
            <Card className="hover:border-primary/40 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Received Today
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {formatCurrency(stats.todayTotal)}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Quick Payment */}
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle>Quick Payment</CardTitle>
                <CardDescription>Record a new payment</CardDescription>
              </CardHeader>
              <CardContent>
                {students.length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground">
                    <p className="mb-2">No students registered</p>
                    <Link
                      href="/students/new"
                      className="text-primary hover:underline"
                    >
                      Register a student first
                    </Link>
                  </div>
                ) : (
                  <QuickPaymentForm students={students} />
                )}
              </CardContent>
            </Card>

            {/* Payments Table */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Payments</CardTitle>
                <CardDescription>Recent payment records</CardDescription>
              </CardHeader>
              <CardContent>
                {payments.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <CreditCard className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No payments recorded yet</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="text-left px-3 py-2">Student</th>
                          <th className="text-left px-3 py-2">Student ID</th>
                          <th className="text-left px-3 py-2">Date</th>
                          <th className="text-left px-3 py-2">Notes</th>
                          <th className="text-right px-3 py-2">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payments.map((payment) => (
                          <tr key={payment.id} className="border-t hover:bg-secondary/40">
                            <td className="px-3 py-2">
                              <Link
                                href={`/students/${payment.student?.id}`}
                                className="font-medium hover:underline"
                              >
                                {payment.student?.name || "Unknown"}
                              </Link>
                            </td>
                            <td className="px-3 py-2 text-muted-foreground">
                              {payment.student?.student_id || "-"}
                            </td>
                            <td className="px-3 py-2">{formatDate(payment.payment_date)}</td>
                            <td className="px-3 py-2 text-muted-foreground">
                              {payment.notes || "-"}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-green-700">
                              {formatCurrency(payment.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
