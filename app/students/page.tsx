import { createClient } from "@/lib/supabase/server";
import { Navigation } from "@/components/navigation";
import { StudentSearch } from "./student-search";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { UserPlus, Users, Sparkles, ArrowRightLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getActiveSessionAndTerm } from "@/lib/session/active-term";

async function getStudents(termId: string, search?: string) {
  const supabase = await createClient();
  let query = supabase
    .from("students")
    .select("*, class:classes(*)")
    .eq("term_id", termId)
    .order("created_at", { ascending: false });

  if (search) {
    query = query.or(`name.ilike.%${search}%,student_id.ilike.%${search}%`);
  }

  const { data } = await query;
  return data || [];
}

async function getClasses(termId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("classes")
    .select("*")
    .eq("term_id", termId)
    .order("name");
  return data || [];
}

interface StudentsPageProps {
  searchParams: Promise<{ search?: string; class?: string }>;
}

export default async function StudentsPage({
  searchParams,
}: StudentsPageProps) {
  const params = await searchParams;
  const { termId } = await getActiveSessionAndTerm();
  if (!termId) redirect("/select-session");

  const students = await getStudents(termId, params.search);
  const classes = await getClasses(termId);

  // Filter by class if specified
  const filteredStudents = params.class
    ? students.filter((s) => s.class_id === params.class)
    : students;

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
                <h1 className="text-2xl md:text-3xl font-bold text-foreground">Students</h1>
                <p className="text-sm text-muted-foreground mt-1">
                  {filteredStudents.length} student
                  {filteredStudents.length !== 1 ? "s" : ""} in the active term
                </p>
              </div>
              <div className="flex gap-2">
                <Button asChild className="min-h-[44px]">
                  <Link href="/students/new">
                    <UserPlus className="h-4 w-4 mr-2" />
                    Register Student
                  </Link>
                </Button>
                <Button asChild variant="outline" className="min-h-[44px]">
                  <Link href="/payments">
                    <ArrowRightLeft className="h-4 w-4 mr-2" />
                    Payments
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Search & Filter
              </CardTitle>
              <CardDescription>Quickly locate students by name, ID or class.</CardDescription>
            </CardHeader>
            <CardContent>
              <StudentSearch classes={classes} />
            </CardContent>
          </Card>

          {/* Students List */}
          {filteredStudents.length === 0 ? (
            <Card>
              <CardContent className="py-12">
                <div className="text-center text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p className="font-medium">No students found</p>
                  <p className="text-sm mt-1">
                    {params.search || params.class
                      ? "Try adjusting your search or filters"
                      : "Register your first student to get started"}
                  </p>
                  {!params.search && !params.class && (
                    <Button asChild className="mt-4" variant="outline">
                      <Link href="/students/new">Register first student</Link>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[860px] text-sm">
                    <thead className="bg-muted/40">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium">Student</th>
                        <th className="px-4 py-3 text-left font-medium">Class</th>
                        <th className="px-4 py-3 text-left font-medium">Type</th>
                        <th className="px-4 py-3 text-right font-medium">Total Fee</th>
                        <th className="px-4 py-3 text-right font-medium">Paid</th>
                        <th className="px-4 py-3 text-right font-medium">Outstanding</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStudents.map((student) => {
                        const paid = (student.total_fee || 0) - (student.outstanding_balance || 0);
                        return (
                          <tr key={student.id} className="border-t hover:bg-muted/20 transition-colors">
                            <td className="px-4 py-3">
                              <Link href={`/students/${student.id}`} className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center overflow-hidden shrink-0">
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
                            <td className="px-4 py-3">
                              {(student.student_type === "new_intake" || student.is_new_intake) ? (
                                <Badge>New Intake</Badge>
                              ) : (
                                <Badge variant="secondary">Returning</Badge>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">{formatCurrency(student.total_fee || 0)}</td>
                            <td className="px-4 py-3 text-right text-green-700 font-medium">{formatCurrency(paid)}</td>
                            <td className="px-4 py-3 text-right text-destructive font-medium">
                              {formatCurrency(student.outstanding_balance || 0)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
