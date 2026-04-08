import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { RegisterStudentForm } from "./register-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { redirect } from "next/navigation"
import { getActiveSessionAndTerm } from "@/lib/session/active-term"

async function getClasses(termId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("classes")
    .select("*")
    .eq("term_id", termId)
    .order("name")
  return data || []
}

export default async function NewStudentPage() {
  const { termId } = await getActiveSessionAndTerm()
  if (!termId) redirect("/select-session")

  const classes = await getClasses(termId)

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-2xl mx-auto px-4 py-6">
        <div className="flex flex-col gap-6">
          {/* Back Button */}
          <Button variant="ghost" asChild className="w-fit -ml-2">
            <Link href="/students">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Students
            </Link>
          </Button>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Register New Student</CardTitle>
              <CardDescription>
                Add a new student to the school system
              </CardDescription>
            </CardHeader>
            <CardContent>
              {classes.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">
                    You need to create at least one class before registering students.
                  </p>
                  <Button asChild>
                    <Link href="/classes">Configure Classes</Link>
                  </Button>
                </div>
              ) : (
                <RegisterStudentForm classes={classes} />
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
