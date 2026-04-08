import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Navigation } from "@/components/navigation";
import { getActiveSessionAndTerm } from "@/lib/session/active-term";
import { Card, CardContent } from "@/components/ui/card";
import { BillCatalogManager } from "./bill-catalog-manager";

async function getBills(termId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("fee_items")
    .select("id, name, amount, is_new_intake_only")
    .eq("term_id", termId)
    .order("created_at", { ascending: false });
  return data || [];
}

export default async function BillsPage() {
  const { termId } = await getActiveSessionAndTerm();
  if (!termId) redirect("/select-session");

  const bills = await getBills(termId);

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="space-y-6">
          <Card className="border-primary/20 bg-gradient-to-r from-primary/10 via-accent/5 to-background">
            <CardContent className="p-6">
              <h1 className="text-2xl md:text-3xl font-bold">Bills</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Create bill items once, then attach them to classes.
              </p>
            </CardContent>
          </Card>

          <BillCatalogManager bills={bills as any} />
        </div>
      </main>
    </div>
  );
}

