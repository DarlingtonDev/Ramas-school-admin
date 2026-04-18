export interface Class {
  id: string;
  name: string;
  school_fee: number;
  uniform_fee?: number;
  description: string | null;
  created_at: string;
}

export interface Student {
  id: string;
  student_id: string;
  name: string;
  surname?: string | null;
  first_name?: string | null;
  middle_name?: string | null;
  date_of_birth?: string | null;
  age?: number | null;
  sex?: string | null;
  religion?: string | null;
  class_id: string;
  image_url: string | null;
  student_type?: "new_intake" | "returning";
  is_new_intake?: boolean;
  requires_uniform?: boolean;
  total_fee: number;
  amount_paid: number;
  outstanding_balance: number;
  guardian_name?: string | null;
  guardian_phone?: string | null;
  town?: string | null;
  last_school_attended?: string | null;
  reason_for_leaving?: string | null;
  father_name?: string | null;
  father_occupation?: string | null;
  father_office_address?: string | null;
  father_phone?: string | null;
  mother_name?: string | null;
  mother_occupation?: string | null;
  mother_office_address?: string | null;
  mother_phone?: string | null;
  residential_address?: string | null;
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
