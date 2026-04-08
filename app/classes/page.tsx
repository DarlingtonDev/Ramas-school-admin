import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { ClassList } from "./class-list"
import { AddClassForm } from "./add-class-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { redirect } from "next/navigation"
import { getActiveSessionAndTerm } from "@/lib/session/active-term"
import Link from "next/link"

async function getClasses(termId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("classes")
    .select("*")
    .eq("term_id", termId)
    .order("name", { ascending: true })
  return data || []
}

async function getBillTemplates(termId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("fee_items")
    .select("id, name, amount, is_new_intake_only")
    .eq("term_id", termId)
    .order("created_at", { ascending: false })
  return data || []
}

async function getClassBillLinks(termId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("class_fee_items")
    .select("class_id, fee_item_id, fee_item:fee_items(amount)")
    .eq("term_id", termId)
  return data || []
}

export default async function ClassesPage() {
  const { termId } = await getActiveSessionAndTerm()
  if (!termId) redirect("/select-session")

  const [classes, billTemplates, classBillLinks] = await Promise.all([
    getClasses(termId),
    getBillTemplates(termId),
    getClassBillLinks(termId),
  ])

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col gap-6">
          <Card className="border-primary/20 bg-gradient-to-r from-primary/10 via-accent/5 to-background">
            <CardContent className="p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-foreground">Classes & Billing</h1>
                <p className="text-muted-foreground text-sm mt-1">
                  Manage class setup and bill templates for new/returning students.
                </p>
              </div>
              <Button asChild variant="outline" className="min-h-[44px]">
                <Link href="/students/new">Go to Student Registration</Link>
              </Button>
            </CardContent>
          </Card>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Add New Class Form */}
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle>Add New Class</CardTitle>
                <CardDescription>
                  Create a class and select applicable bills.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AddClassForm feeItems={billTemplates as any} />
              </CardContent>
            </Card>

            {/* Class List */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>All Classes</CardTitle>
                <CardDescription>
                  {classes.length} class{classes.length !== 1 ? "es" : ""} configured
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ClassList classes={classes} billLinks={classBillLinks as any} />
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
