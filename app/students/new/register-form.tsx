"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getActiveTermId } from "@/lib/session/get-active-term-id";
import type { Class } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { Upload, User } from "lucide-react";
interface RegisterStudentFormProps {
  classes: Class[];
}

export function RegisterStudentForm({ classes }: RegisterStudentFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isNewIntake, setIsNewIntake] = useState(true);
  const [hasDisability, setHasDisability] = useState<"yes" | "no">("no");
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [guardianPreview, setGuardianPreview] = useState<string | null>(null);
  const [guardianPassportFile, setGuardianPassportFile] = useState<File | null>(null);
  const [classBills, setClassBills] = useState<
    Array<{ id: string; name: string; amount: number; isNewIntakeOnly: boolean }>
  >([]);
  const [autoTypeNote, setAutoTypeNote] = useState<string | null>(null);

  const selectedClass = classes.find((c) => c.id === selectedClassId);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  function generateStudentId() {
    const year = new Date().getFullYear().toString().slice(-2);
    const random = Math.floor(Math.random() * 10000)
      .toString()
      .padStart(4, "0");
    return `Ramas/${year}/${random}`;
  }

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  function handleGuardianPassportChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setGuardianPassportFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setGuardianPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  async function loadClassBills(classId: string, intake: boolean) {
    const termId = getActiveTermId();
    if (!termId || !classId) {
      setClassBills([]);
      return;
    }

    const supabase = createClient();
    const { data } = await supabase
      .from("class_fee_items")
      .select("fee_item:fee_items(id, name, amount, is_new_intake_only)")
      .eq("term_id", termId)
      .eq("class_id", classId);

    const rows =
      (data || [])
        .map((row: any) => row.fee_item)
        .filter(Boolean)
        .map((item: any) => ({
          id: item.id as string,
          name: item.name as string,
          amount: Number(item.amount || 0),
          isNewIntakeOnly: Boolean(item.is_new_intake_only),
        })) || [];

    setClassBills(intake ? rows : rows.filter((r) => !r.isNewIntakeOnly));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setAutoTypeNote(null);

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const classId = selectedClassId;
    const guardianName = (formData.get("guardianName") as string) || null;
    const guardianPhone = (formData.get("guardianPhone") as string) || null;
    const stateOfOrigin = (formData.get("stateOfOrigin") as string) || null;
    const localGovernment = (formData.get("localGovernment") as string) || null;
    const disabilityNotes = (formData.get("disabilityNotes") as string) || null;
    const hasDisabilityFlag = hasDisability === "yes";

    if (!name || !classId) {
      setError("Please fill in all required fields");
      setLoading(false);
      return;
    }

    const termId = getActiveTermId();
    if (!termId) {
      setError("Please select a term first.");
      setLoading(false);
      return;
    }

    const supabase = createClient();
    let imageUrl: string | null = null;
    let guardianPassportUrl: string | null = null;

    // Upload image if provided
    if (imageFile) {
      const fileExt = imageFile.name.split(".").pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("student-photos")
        .upload(fileName, imageFile);

      if (uploadError) {
        // If bucket doesn't exist, continue without image
        console.log("Image upload skipped:", uploadError.message);
      } else {
        const { data: urlData } = supabase.storage
          .from("student-photos")
          .getPublicUrl(fileName);
        imageUrl = urlData.publicUrl;
      }
    }

    // Upload guardian passport if provided
    if (guardianPassportFile) {
      const fileExt = guardianPassportFile.name.split(".").pop();
      const fileName = `guardian-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("student-photos")
        .upload(fileName, guardianPassportFile);

      if (uploadError) {
        console.log("Guardian passport upload skipped:", uploadError.message);
      } else {
        const { data: urlData } = supabase.storage
          .from("student-photos")
          .getPublicUrl(fileName);
        guardianPassportUrl = urlData.publicUrl;
      }
    }

    // Calculate from selected class + class-bill links
    let totalFee = 0;
    let amountPaid = 0;
    let assignedBills: Array<{ id: string; name: string; amount: number; isNewIntakeOnly: boolean }> = [];

    const { data: classBillData } = await supabase
      .from("class_fee_items")
      .select("fee_item:fee_items(id, name, amount, is_new_intake_only)")
      .eq("term_id", termId)
      .eq("class_id", classId);

    let resolvedStudentType: "new_intake" | "returning" = isNewIntake ? "new_intake" : "returning";

    const { data: currentTerm } = await supabase
      .from("terms")
      .select("session_id, term_number")
      .eq("id", termId)
      .single();

    if (currentTerm?.session_id && currentTerm?.term_number) {
      const { data: prevTerms } = await supabase
        .from("terms")
        .select("id")
        .eq("session_id", currentTerm.session_id)
        .lt("term_number", currentTerm.term_number);

      const prevTermIds = (prevTerms || []).map((t: any) => t.id).filter(Boolean);
      if (prevTermIds.length > 0) {
        let duplicateQuery = supabase
          .from("students")
          .select("id")
          .in("term_id", prevTermIds)
          .ilike("name", name.trim())
          .limit(1);

        if (guardianPhone?.trim()) {
          duplicateQuery = duplicateQuery.eq("guardian_phone", guardianPhone.trim());
        }

        const { data: previousMatch } = await duplicateQuery;
        if ((previousMatch || []).length > 0) {
          resolvedStudentType = "returning";
          setAutoTypeNote("Student matched a previous term record and was marked as returning.");
        }
      }
    }

    assignedBills =
      (classBillData || [])
        .map((row: any) => row.fee_item)
        .filter(Boolean)
        .map((item: any) => ({
          id: item.id as string,
          name: item.name as string,
          amount: Number(item.amount || 0),
          isNewIntakeOnly: Boolean(item.is_new_intake_only),
        }))
        .filter((b) => (resolvedStudentType === "new_intake" ? true : !b.isNewIntakeOnly)) || [];

    totalFee = (selectedClass?.school_fee || 0) + assignedBills.reduce((sum, b) => sum + b.amount, 0);

    amountPaid = parseFloat(formData.get("amountPaid") as string) || 0;

    const { data: studentData, error: insertError } = await supabase
      .from("students")
      .insert({
        name,
        student_id: generateStudentId(),
        class_id: classId,
        image_url: imageUrl,
        student_type: resolvedStudentType,
        total_fee: totalFee,
        outstanding_balance: totalFee - amountPaid,
        term_id: termId,
        guardian_name: guardianName,
        guardian_phone: guardianPhone,
        guardian_passport_url: guardianPassportUrl,
        student_passport_url: imageUrl,
        state_of_origin: stateOfOrigin,
        local_government: localGovernment,
        has_disability: hasDisabilityFlag,
        disability_notes: hasDisabilityFlag ? disabilityNotes : null,
      })
      .select();

    console.log(studentData);

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    if (amountPaid > 0) {
      const { error: paymentError } = await supabase.from("payments").insert({
        student_id: studentData[0].id,
        amount: amountPaid,
        notes: null,
        term_id: termId,
      });

      if (paymentError) {
        setError(paymentError.message);
        setLoading(false);
        return;
      }
    }

    // Snapshot student bill lines for this term
    {
      const { error: billInsertError } = await supabase.from("student_bills").insert(
        [
          {
            term_id: termId,
            student_id: studentData[0].id,
            bill_template_id: null,
            name: "School Fee",
            amount: selectedClass?.school_fee || 0,
          },
          ...assignedBills.map((b) => ({
            term_id: termId,
            student_id: studentData[0].id,
            bill_template_id: null,
            name: b.name,
            amount: b.amount,
          })),
        ].map((b) => ({
          term_id: termId,
          student_id: b.student_id,
          bill_template_id: b.bill_template_id,
          name: b.name,
          amount: b.amount,
        })),
      );

      if (billInsertError) {
        setError(billInsertError.message);
        setLoading(false);
        return;
      }
    }

    router.push("/students");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup>
        {/* Photo Upload */}
        <Field>
          <FieldLabel>Student Photo</FieldLabel>
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center overflow-hidden">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="h-8 w-8 text-muted-foreground" />
              )}
            </div>
            <label className="cursor-pointer">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
              <div className="flex items-center gap-2 px-4 py-2 border rounded-lg hover:bg-secondary transition-colors min-h-[44px]">
                <Upload className="h-4 w-4" />
                <span className="text-sm">Upload Photo</span>
              </div>
            </label>
          </div>
        </Field>

        {/* Name */}
        <Field>
          <FieldLabel htmlFor="name">Student Name *</FieldLabel>
          <Input
            id="name"
            name="name"
            placeholder="Enter full name"
            required
            className="min-h-[44px]"
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor="stateOfOrigin">State of Origin</FieldLabel>
            <Input
              id="stateOfOrigin"
              name="stateOfOrigin"
              placeholder="e.g., Lagos"
              className="min-h-[44px]"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="localGovernment">Local Government</FieldLabel>
            <Input
              id="localGovernment"
              name="localGovernment"
              placeholder="e.g., Ikeja"
              className="min-h-[44px]"
            />
          </Field>
        </div>

        <Field>
          <FieldLabel>Disability</FieldLabel>
          <Select value={hasDisability} onValueChange={(v) => setHasDisability(v as "yes" | "no")}>
            <SelectTrigger className="min-h-[44px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="no">No</SelectItem>
              <SelectItem value="yes">Yes</SelectItem>
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel htmlFor="disabilityNotes">Disability Notes</FieldLabel>
          <Input
            id="disabilityNotes"
            name="disabilityNotes"
            placeholder="Optional notes"
            className="min-h-[44px]"
          />
        </Field>

        <div className="rounded-lg border p-4 space-y-4">
          <p className="text-sm font-semibold">Guardian Information</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field>
              <FieldLabel htmlFor="guardianName">Guardian Name</FieldLabel>
              <Input
                id="guardianName"
                name="guardianName"
                placeholder="Enter guardian full name"
                className="min-h-[44px]"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="guardianPhone">Guardian Phone</FieldLabel>
              <Input
                id="guardianPhone"
                name="guardianPhone"
                placeholder="e.g., 08012345678"
                className="min-h-[44px]"
              />
            </Field>
          </div>

          <Field>
            <FieldLabel>Guardian Passport</FieldLabel>
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                {guardianPreview ? (
                  <img
                    src={guardianPreview}
                    alt="Guardian preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleGuardianPassportChange}
                  className="hidden"
                />
                <div className="flex items-center gap-2 px-4 py-2 border rounded-lg hover:bg-secondary transition-colors min-h-[44px]">
                  <Upload className="h-4 w-4" />
                  <span className="text-sm">Upload Guardian Passport</span>
                </div>
              </label>
            </div>
          </Field>
        </div>

        {/* Class */}
        <Field>
          <FieldLabel>Class *</FieldLabel>
          <Select
            value={selectedClassId}
            onValueChange={(value) => {
              setSelectedClassId(value);
              loadClassBills(value, isNewIntake);
            }}
          >
            <SelectTrigger className="min-h-[44px]">
              <SelectValue placeholder="Select a class" />
            </SelectTrigger>
            <SelectContent>
              {classes.map((cls) => (
                <SelectItem key={cls.id} value={cls.id}>
                  {cls.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        {/* Registration Type */}
        <Field>
          <div className="flex items-center justify-between">
            <div>
              <FieldLabel className="mb-0">New Intake</FieldLabel>
              <p className="text-sm text-muted-foreground">
                {isNewIntake
                  ? "Fee will be set automatically from class price"
                  : "Enter outstanding balance manually"}
              </p>
            </div>
            <Switch
              checked={isNewIntake}
              onCheckedChange={(checked) => {
                setIsNewIntake(checked);
                if (selectedClassId) {
                  loadClassBills(selectedClassId, checked);
                }
              }}
            />
          </div>
        </Field>

        {selectedClass && (
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4 space-y-3">
              <p className="font-semibold">Fee Breakdown</p>
              <div className="flex items-center justify-between text-sm">
                <span>School Fee</span>
                <span>{formatCurrency(selectedClass.school_fee || 0)}</span>
              </div>
              {classBills.map((bill) => (
                <div key={bill.id} className="flex items-center justify-between text-sm">
                  <span>
                    {bill.name}
                    {bill.isNewIntakeOnly ? (
                      <span className="text-xs text-muted-foreground"> (new intake only)</span>
                    ) : null}
                  </span>
                  <span>{formatCurrency(bill.amount)}</span>
                </div>
              ))}
              <div className="border-t pt-2 flex items-center justify-between font-semibold">
                <span>Total</span>
                <span>
                  {formatCurrency(
                    (selectedClass.school_fee || 0) +
                      classBills.reduce((sum, b) => sum + b.amount, 0),
                  )}
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        <Field>
          <FieldLabel htmlFor="amountPaid">Amount Paid Now (NGN)</FieldLabel>
          <Input
            id="amountPaid"
            name="amountPaid"
            type="number"
            min="0"
            step="0.01"
            defaultValue="0"
            className="min-h-[44px]"
          />
        </Field>

        {error && <p className="text-sm text-destructive">{error}</p>}
        {autoTypeNote && <p className="text-sm text-primary">{autoTypeNote}</p>}

        <Button
          type="submit"
          disabled={loading}
          className="w-full min-h-[44px]"
        >
          {loading && <Spinner className="mr-2" />}
          Register Student
        </Button>
      </FieldGroup>
    </form>
  );
}
