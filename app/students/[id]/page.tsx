import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { StudentDetails } from "./student-details"
import { PaymentHistory } from "./payment-history"
import { AddPaymentForm } from "./add-payment-form"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Users } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { redirect } from "next/navigation"
import { getActiveSessionAndTerm } from "@/lib/session/active-term"

async function getStudent(termId: string, id: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("students")
    .select("*, class:classes(*)")
    .eq("id", id)
    .eq("term_id", termId)
    .single()
  return data
}

async function getPayments(termId: string, studentId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("payments")
    .select("*")
    .eq("student_id", studentId)
    .eq("term_id", termId)
    .order("payment_date", { ascending: false })
  return data || []
}

async function getClasses(termId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("classes")
    .select("*")
    .eq("term_id", termId)
    .order("name")
  return data || []
}

interface StudentPageProps {
  params: Promise<{ id: string }>
}

export default async function StudentPage({ params }: StudentPageProps) {
  const { id } = await params

  const { termId } = await getActiveSessionAndTerm()
  if (!termId) redirect("/select-session")

  const [student, payments, classes] = await Promise.all([
    getStudent(termId, id),
    getPayments(termId, id),
    getClasses(termId),
  ])

  if (!student) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex flex-col gap-6">
          {/* Back Button */}
          <Button variant="ghost" asChild className="w-fit -ml-2">
            <Link href="/students">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Students
            </Link>
          </Button>

          {/* Student Header */}
          <StudentDetails student={student} classes={classes} />

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Add Payment */}
            <Card>
              <CardHeader>
                <CardTitle>Record Payment</CardTitle>
                <CardDescription>
                  Add a new payment for this student
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AddPaymentForm studentId={student.id} />
              </CardContent>
            </Card>

            {/* Payment History */}
            <Card>
              <CardHeader>
                <CardTitle>Payment History</CardTitle>
                <CardDescription>
                  {payments.length} payment{payments.length !== 1 ? "s" : ""} recorded
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PaymentHistory payments={payments} />
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
