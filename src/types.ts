export interface Profile {
  id: string;
  full_name: string;
  avatar_url?: string;
}

export interface Reminder {
  id: string;
  user_id: string;
  medicine_name: string;
  dosage?: string;
  time: string;
  days_count?: number;
  is_completed: boolean;
  created_at: string;
}

export interface SymptomLog {
  id: string;
  user_id: string;
  symptoms: string;
  age: number;
  duration: string;
  analysis_result?: SymptomAnalysis;
  created_at: string;
}

export interface SymptomAnalysis {
  common_causes: string[];
  home_care: string[];
  see_doctor: string[];
  disclaimer: string;
}
