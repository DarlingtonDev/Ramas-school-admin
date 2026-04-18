import { createClient } from "@/lib/supabase/server";
import { Navigation } from "@/components/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Users,
  GraduationCap,
  CreditCard,
  TrendingUp,
  UserPlus,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getActiveSessionAndTerm } from "@/lib/session/active-term";

async function getDashboardStats(termId: string, sessionId: string) {
  const supabase = await createClient();

  const [studentsResult, classesResult, paymentsResult, currentTermResult] = await Promise.all([
    supabase
      .from("students")
      .select("id, outstanding_balance, total_fee, student_type")
      .eq("term_id", termId),
    supabase.from("classes").select("id").eq("term_id", termId),
    supabase
      .from("payments")
      .select("amount")
      .eq("term_id", termId)
      .order("created_at", { ascending: false }),
    supabase
      .from("terms")
      .select("id, term_number")
      .eq("id", termId)
      .eq("session_id", sessionId)
      .single(),
  ]);

  const students = studentsResult.data || [];
  const totalStudents = students.length;
  const totalOutstanding = students.reduce(
    (sum, s) => sum + (s.outstanding_balance || 0),
    0,
  );
  const totalCollected = paymentsResult.data?.reduce((sum, p) => sum + Number(p.amount || 0), 0) || 0;
  const totalClasses = classesResult.data?.length || 0;
  const recentPayments =
    paymentsResult.data?.reduce((sum, p) => sum + p.amount, 0) || 0;
  const newStudentsCount = students.filter((s) => s.student_type === "new_intake").length;

  let previousTermNewStudentsCount = 0;
  const currentTermNumber = currentTermResult.data?.term_number;
  if (currentTermNumber && currentTermNumber > 1) {
    const { data: prevTerm } = await supabase
      .from("terms")
      .select("id")
      .eq("session_id", sessionId)
      .eq("term_number", currentTermNumber - 1)
      .single();

    if (prevTerm?.id) {
      const { data: prevTermStudents } = await supabase
        .from("students")
        .select("id")
        .eq("term_id", prevTerm.id)
        .eq("student_type", "new_intake");
      previousTermNewStudentsCount = prevTermStudents?.length || 0;
    }
  }

  return {
    totalStudents,
    totalClasses,
    totalOutstanding,
    totalCollected,
    recentPayments,
    newStudentsCount,
    previousTermNewStudentsCount,
  };
}

async function getRecentStudents(termId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("students")
    .select("*, class:classes(*)")
    .eq("term_id", termId)
    .order("created_at", { ascending: false })
    .limit(5);
  return data || [];
}

export default async function DashboardPage() {
  const { termId, sessionId } = await getActiveSessionAndTerm();
  if (!termId || !sessionId) {
    redirect("/select-session");
  }

  const stats = await getDashboardStats(termId, sessionId);
  const recentStudents = await getRecentStudents(termId);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col gap-6">
          <Card className="border-primary/20 bg-gradient-to-r from-primary/10 via-accent/5 to-background">
            <CardContent className="p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-foreground">Dashboard</h1>
                <p className="text-muted-foreground text-sm mt-1">
                  Track your term progress, student growth and finance activity.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild className="min-h-[44px]">
                  <Link href="/students/new">
                    <UserPlus className="h-4 w-4 mr-2" />
                    Register Student
                  </Link>
                </Button>
                <Button asChild variant="outline" className="min-h-[44px]">
                  <Link href="/payments">View Payments</Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="hover:border-primary/40 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Total Students
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.totalStudents}</p>
              </CardContent>
            </Card>

            <Card className="hover:border-primary/40 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <GraduationCap className="h-4 w-4" />
                  Classes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.totalClasses}</p>
              </CardContent>
            </Card>

            <Card className="hover:border-primary/40 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Collected
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(stats.totalCollected)}
                </p>
              </CardContent>
            </Card>

            <Card className="hover:border-primary/40 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  Outstanding
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-destructive">
                  {formatCurrency(stats.totalOutstanding)}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="border-primary/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                New Students Progress
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <p className="text-lg font-semibold">
                {stats.newStudentsCount} new students this term
              </p>
              <p className="text-sm text-muted-foreground">
                Previous term: {stats.previousTermNewStudentsCount}
              </p>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <div className="grid sm:grid-cols-3 gap-4">
            <Card className="hover:border-primary/50 transition-colors">
              <Link href="/students/new" className="block p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <UserPlus className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">New Intake</h3>
                    <p className="text-sm text-muted-foreground">
                      Register a new student
                    </p>
                  </div>
                </div>
              </Link>
            </Card>

            <Card className="hover:border-primary/50 transition-colors">
              <Link href="/payments" className="block p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center">
                    <CreditCard className="h-6 w-6 text-accent" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Record Payment</h3>
                    <p className="text-sm text-muted-foreground">
                      Add a new payment
                    </p>
                  </div>
                </div>
              </Link>
            </Card>

            <Card className="hover:border-primary/50 transition-colors">
              <Link href="/classes" className="block p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
                    <GraduationCap className="h-6 w-6 text-secondary-foreground" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Manage Classes</h3>
                    <p className="text-sm text-muted-foreground">
                      Configure class fees
                    </p>
                  </div>
                </div>
              </Link>
            </Card>
          </div>

          {/* Recent Students */}
          <Card className="border-0 shadow-none bg-transparent">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Recent Registrations</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/students" className="flex items-center gap-1">
                  View all
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {recentStudents.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No students registered yet</p>
                  <Button asChild className="mt-4" variant="outline">
                    <Link href="/students/new">Register first student</Link>
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full min-w-[760px] text-sm">
                    <thead className="bg-muted/40">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium">Student</th>
                        <th className="px-4 py-3 text-left font-medium">Class</th>
                        <th className="px-4 py-3 text-right font-medium">Total Fee</th>
                        <th className="px-4 py-3 text-right font-medium">Outstanding</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentStudents.map((student) => (
                        <tr key={student.id} className="border-t hover:bg-muted/20">
                          <td className="px-4 py-3">
                            <Link href={`/students/${student.id}`} className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                                {student.image_url ? (
                                  <img
                                    src={student.image_url}
                                    alt={student.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Users className="h-4 w-4 text-muted-foreground" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium truncate">{student.name}</p>
                                <p className="text-xs text-muted-foreground truncate">{student.student_id}</p>
                              </div>
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">{student.class?.name || "No class"}</td>
                          <td className="px-4 py-3 text-right">{formatCurrency(student.total_fee || 0)}</td>
                          <td className="px-4 py-3 text-right text-destructive font-medium">
                            {formatCurrency(student.outstanding_balance || 0)}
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
      </main>
    </div>
  );
}
