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
  const [requiresUniform, setRequiresUniform] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [dateOfBirthValue, setDateOfBirthValue] = useState<string>("");
  const [classBills, setClassBills] = useState<
    Array<{ id: string; name: string; amount: number; isNewIntakeOnly: boolean }>
  >([]);
  const [autoTypeNote, setAutoTypeNote] = useState<string | null>(null);

  const selectedClass = classes.find((c) => c.id === selectedClassId);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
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

  function calculateAgeFromDob(dob: string): number | null {
    if (!dob) return null;
    const birth = new Date(dob);
    if (Number.isNaN(birth.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const hasNotHadBirthdayThisYear =
      today.getMonth() < birth.getMonth() ||
      (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
    if (hasNotHadBirthdayThisYear) age -= 1;
    return age < 0 ? null : age;
  }

  async function loadClassBills(classId: string, intake: boolean) {
    const termId = getActiveTermId();
    if (!termId) {
      setClassBills([]);
      return;
    }

    const supabase = createClient();
    const classLinkedRows = classId
      ? (
          await supabase
            .from("class_fee_items")
            .select("fee_item:fee_items(id, name, amount, is_new_intake_only)")
            .eq("term_id", termId)
            .eq("class_id", classId)
        ).data || []
      : [];
    const globalNewIntakeRows = intake
      ? (
          await supabase
            .from("fee_items")
            .select("id, name, amount, is_new_intake_only")
            .eq("term_id", termId)
            .eq("is_new_intake_only", true)
        ).data || []
      : [];

    const normalizedClass = classLinkedRows
      .map((row: any) => row.fee_item)
      .filter(Boolean)
      .map((item: any) => ({
        id: item.id as string,
        name: item.name as string,
        amount: Number(item.amount || 0),
        isNewIntakeOnly: Boolean(item.is_new_intake_only),
      }));
    const normalizedGlobal = globalNewIntakeRows.map((item: any) => ({
      id: item.id as string,
      name: item.name as string,
      amount: Number(item.amount || 0),
      isNewIntakeOnly: Boolean(item.is_new_intake_only),
    }));

    const merged = [...normalizedClass, ...normalizedGlobal].reduce<
      Array<{ id: string; name: string; amount: number; isNewIntakeOnly: boolean }>
    >((acc, bill) => {
      if (!acc.some((x) => x.id === bill.id)) acc.push(bill);
      return acc;
    }, []);

    setClassBills(intake ? merged : merged.filter((r) => !r.isNewIntakeOnly));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setAutoTypeNote(null);

    const formData = new FormData(e.currentTarget);
    const surname = (formData.get("surname") as string).trim();
    const firstName = (formData.get("firstName") as string).trim();
    const middleName = ((formData.get("middleName") as string) || "").trim();
    const name = [surname, firstName, middleName].filter(Boolean).join(" ");
    const classId = selectedClassId;
    const stateOfOrigin = (formData.get("stateOfOrigin") as string) || null;
    const localGovernment = (formData.get("localGovernment") as string) || null;
    const town = (formData.get("town") as string) || null;
    const dateOfBirth = (formData.get("dateOfBirth") as string) || null;
    const ageRaw = Number((formData.get("age") as string) || "");
    const sex = (formData.get("sex") as string) || null;
    const religion = (formData.get("religion") as string) || null;
    const lastSchoolAttended = (formData.get("lastSchoolAttended") as string) || null;
    const reasonForLeaving = (formData.get("reasonForLeaving") as string) || null;
    const fatherName = (formData.get("fatherName") as string) || null;
    const fatherOccupation = (formData.get("fatherOccupation") as string) || null;
    const fatherOfficeAddress = (formData.get("fatherOfficeAddress") as string) || null;
    const fatherPhone = (formData.get("fatherPhone") as string) || null;
    const motherName = (formData.get("motherName") as string) || null;
    const motherOccupation = (formData.get("motherOccupation") as string) || null;
    const motherOfficeAddress = (formData.get("motherOfficeAddress") as string) || null;
    const motherPhone = (formData.get("motherPhone") as string) || null;
    const residentialAddress = (formData.get("residentialAddress") as string) || null;
    const disabilityNotes = (formData.get("disabilityNotes") as string) || null;
    const hasDisabilityFlag = hasDisability === "yes";

    if (!surname || !firstName) {
      setError("Surname and first name are required.");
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

    // Calculate from selected class + class-bill links
    let totalFee = 0;
    let amountPaid = 0;
    let assignedBills: Array<{ id: string; name: string; amount: number; isNewIntakeOnly: boolean }> = [];

    const classBillData = classId
      ? (
          await supabase
            .from("class_fee_items")
            .select("fee_item:fee_items(id, name, amount, is_new_intake_only)")
            .eq("term_id", termId)
            .eq("class_id", classId)
        ).data
      : [];
    const globalNewIntakeBills =
      isNewIntake
        ? (
            await supabase
              .from("fee_items")
              .select("id, name, amount, is_new_intake_only")
              .eq("term_id", termId)
              .eq("is_new_intake_only", true)
          ).data || []
        : [];

    const resolvedStudentType: "new_intake" | "returning" = isNewIntake ? "new_intake" : "returning";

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

        if (fatherPhone?.trim()) {
          duplicateQuery = duplicateQuery.eq("father_phone", fatherPhone.trim());
        } else if (motherPhone?.trim()) {
          duplicateQuery = duplicateQuery.eq("mother_phone", motherPhone.trim());
        }

        const { data: previousMatch } = await duplicateQuery;
        if ((previousMatch || []).length > 0 && isNewIntake) {
          setAutoTypeNote(
            "Existing record found in a previous term. New Intake is still applied because you selected it.",
          );
        }
      }
    }

    const normalizedClassBills = (classBillData || [])
      .map((row: any) => row.fee_item)
      .filter(Boolean)
      .map((item: any) => ({
        id: item.id as string,
        name: item.name as string,
        amount: Number(item.amount || 0),
        isNewIntakeOnly: Boolean(item.is_new_intake_only),
      }));
    const normalizedGlobalNewIntakeBills = globalNewIntakeBills.map((item: any) => ({
      id: item.id as string,
      name: item.name as string,
      amount: Number(item.amount || 0),
      isNewIntakeOnly: Boolean(item.is_new_intake_only),
    }));

    assignedBills = [...normalizedClassBills, ...normalizedGlobalNewIntakeBills].reduce<
      Array<{ id: string; name: string; amount: number; isNewIntakeOnly: boolean }>
    >((acc, bill) => {
      if (!acc.some((x) => x.id === bill.id)) acc.push(bill);
      return acc;
    }, []);
    if (resolvedStudentType !== "new_intake") {
      assignedBills = assignedBills.filter((b) => !b.isNewIntakeOnly);
    }

    const schoolFee = selectedClass?.school_fee || 0;
    const uniformFee = requiresUniform ? Number(selectedClass?.uniform_fee || 0) : 0;
    totalFee = schoolFee + uniformFee + assignedBills.reduce((sum, b) => sum + b.amount, 0);

    amountPaid = parseFloat(formData.get("amountPaid") as string) || 0;

    const { data: studentData, error: insertError } = await supabase
      .from("students")
      .insert({
        name,
        surname,
        first_name: firstName,
        middle_name: middleName || null,
        date_of_birth: dateOfBirth,
        age: Number.isNaN(ageRaw) ? calculateAgeFromDob(dateOfBirth || "") : ageRaw,
        sex,
        religion,
        student_id: generateStudentId(),
        class_id: classId || null,
        image_url: imageUrl,
        student_type: resolvedStudentType,
        requires_uniform: requiresUniform,
        total_fee: totalFee,
        outstanding_balance: totalFee - amountPaid,
        term_id: termId,
        student_passport_url: imageUrl,
        state_of_origin: stateOfOrigin,
        local_government: localGovernment,
        town,
        last_school_attended: lastSchoolAttended,
        reason_for_leaving: reasonForLeaving,
        father_name: fatherName,
        father_occupation: fatherOccupation,
        father_office_address: fatherOfficeAddress,
        father_phone: fatherPhone,
        mother_name: motherName,
        mother_occupation: motherOccupation,
        mother_office_address: motherOfficeAddress,
        mother_phone: motherPhone,
        residential_address: residentialAddress,
        has_disability: hasDisabilityFlag,
        disability_notes: hasDisabilityFlag ? disabilityNotes : null,
      })
      .select();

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
            amount: schoolFee,
          },
          ...(uniformFee > 0
            ? [
                {
                  term_id: termId,
                  student_id: studentData[0].id,
                  bill_template_id: null,
                  name: "School Uniform",
                  amount: uniformFee,
                },
              ]
            : []),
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

        <div className="rounded-lg border p-4 space-y-4">
          <p className="text-sm font-semibold">Student Bio Data</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field>
              <FieldLabel htmlFor="surname">Surname *</FieldLabel>
              <Input id="surname" name="surname" required className="min-h-[44px]" />
            </Field>
            <Field>
              <FieldLabel htmlFor="firstName">First Name *</FieldLabel>
              <Input id="firstName" name="firstName" required className="min-h-[44px]" />
            </Field>
            <Field>
              <FieldLabel htmlFor="middleName">Middle Name</FieldLabel>
              <Input id="middleName" name="middleName" className="min-h-[44px]" />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Input
              id="dateOfBirth"
              name="dateOfBirth"
              type="date"
              value={dateOfBirthValue}
              onChange={(e) => setDateOfBirthValue(e.target.value)}
              className="min-h-[44px]"
            />
            <Input
              id="age"
              name="age"
              type="number"
              min="0"
              value={calculateAgeFromDob(dateOfBirthValue) ?? ""}
              readOnly
              placeholder="Auto-calculated"
              className="min-h-[44px] bg-muted"
            />
            <Input id="sex" name="sex" placeholder="Sex" className="min-h-[44px]" />
            <Input id="religion" name="religion" placeholder="Religion" className="min-h-[44px]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input name="lastSchoolAttended" placeholder="Last school attended" className="min-h-[44px]" />
            <Input name="reasonForLeaving" placeholder="Reason for leaving previous school" className="min-h-[44px]" />
          </div>
        </div>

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
        <Input id="town" name="town" placeholder="Town" className="min-h-[44px]" />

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

        {/* Class */}
        <Field>
          <FieldLabel>Class (Optional)</FieldLabel>
          <Select
            value={selectedClassId}
            onValueChange={(value) => {
              setSelectedClassId(value);
              loadClassBills(value, isNewIntake);
            }}
          >
            <SelectTrigger className="min-h-[44px]">
              <SelectValue placeholder="Select a class (optional)" />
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
        {selectedClass && (
          <Field>
            <div className="flex items-center justify-between">
              <div>
                <FieldLabel className="mb-0">Needs Uniform</FieldLabel>
                <p className="text-sm text-muted-foreground">Apply class uniform fee to this student.</p>
              </div>
              <Switch checked={requiresUniform} onCheckedChange={setRequiresUniform} />
            </div>
          </Field>
        )}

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
              {requiresUniform ? (
                <div className="flex items-center justify-between text-sm">
                  <span>School Uniform</span>
                  <span>{formatCurrency(selectedClass.uniform_fee || 0)}</span>
                </div>
              ) : null}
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
                      (requiresUniform ? selectedClass.uniform_fee || 0 : 0) +
                      classBills.reduce((sum, b) => sum + b.amount, 0),
                  )}
                </span>
              </div>
            </CardContent>
          </Card>
        )}
        <div className="rounded-lg border p-4 space-y-4">
          <p className="text-sm font-semibold">Parent Details</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input name="fatherName" placeholder="Father's Name" className="min-h-[44px]" />
            <Input name="fatherPhone" placeholder="Father's Phone Number" className="min-h-[44px]" />
            <Input name="fatherOccupation" placeholder="Father's Occupation" className="min-h-[44px]" />
            <Input name="fatherOfficeAddress" placeholder="Father's Office/Business Address" className="min-h-[44px]" />
            <Input name="motherName" placeholder="Mother's Name" className="min-h-[44px]" />
            <Input name="motherPhone" placeholder="Mother's Phone Number" className="min-h-[44px]" />
            <Input name="motherOccupation" placeholder="Mother's Occupation" className="min-h-[44px]" />
            <Input name="motherOfficeAddress" placeholder="Mother's Office/Business Address" className="min-h-[44px]" />
          </div>
          <Input name="residentialAddress" placeholder="Current Residential Address" className="min-h-[44px]" />
        </div>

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
