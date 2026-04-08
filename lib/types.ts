export interface Class {
  id: string;
  name: string;
  school_fee: number;
  description: string | null;
  created_at: string;
}

export interface Student {
  id: string;
  student_id: string;
  name: string;
  class_id: string;
  image_url: string | null;
  student_type?: "new_intake" | "returning";
  is_new_intake?: boolean;
  total_fee: number;
  amount_paid: number;
  outstanding_balance: number;
  guardian_name?: string | null;
  guardian_phone?: string | null;
  guardian_passport_url?: string | null;
  student_passport_url?: string | null;
  state_of_origin?: string | null;
  local_government?: string | null;
  has_disability?: boolean;
  disability_notes?: string | null;
  created_at: string;
  class?: Class;
}

export interface Payment {
  id: string;
  student_id: string;
  amount: number;
  payment_date: string;
  notes: string | null;
  created_at: string;
  student?: Student;
}
