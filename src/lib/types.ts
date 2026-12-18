export interface ProgrammeCardData {
  id: number;
  course_name: string;
  course_type: number | null;
  course_type_label: string | null;
  academy: string | null;
  city: string | null;
  subject: string | null;
  teaching_languages: string;
  duration: string | null;
  beginning: string | null;
  tuition_fees: string | null;
  ielts_overall: number | null;
  ielts_listening: number | null;
  ielts_reading: number | null;
  ielts_speaking: number | null;
  ielts_writing: number | null;
  ielts_subscores_stated: number | null;
  toefl_ibt_min: number | null;
  cefr_english: string | null;
  cefr_german: string | null;
  no_ielts_stated: number | null;
  no_deadline: number | null;
  gre_required: number;
  gmat_required: number;
  work_experience_required: number;
  uni_assist: number;
  website?: string | null;
  has_german_info?: number | null;
  next_deadline: string | null;
  next_intake: string | null;
  next_group: string | null;
  next_semester?: string | null;
  upcoming_count: number;
  subject_groups: string | null;
  fields: string | null;
}

export interface DeadlineRow {
  id: number;
  programme_id: number;
  applicant_group: string | null;
  applicant_group_raw: string | null;
  semester: string | null;
  semester_inferred: number;
  intake_label: string | null;
  start_date: string | null;
  deadline_date: string | null;
  end_date: string | null;
  raw_text: string | null;
  source: string;
  date_inferred: number;
  confidence: number | null;
}

export interface LanguageTestRow {
  language: string;
  test_type: string;
  label: string | null;
  variant: string | null;
  score: number | null;
  score_text: string | null;
  subscores_json: string | null;
  raw_text: string | null;
}

export interface Section {
  label: string;
  text: string;
}

export interface ProgrammeDetailRow extends Omit<ProgrammeCardData, "next_deadline" | "next_intake" | "next_group" | "upcoming_count" | "subject_groups" | "fields"> {
  course_name_short: string | null;
  application_deadline_summary: string | null;
  image: string | null;
  detail_url: string | null;
  degree_awarded: string | null;
  course_location: string | null;
  full_part_time: string | null;
  mode_of_study: string | null;
  combined_master_phd: string | null;
  joint_degree: string | null;
  description_text: string | null;
  academic_requirements_text: string | null;
  english_requirements_text: string | null;
  german_requirements_text: string | null;
  language_exemptions_text: string | null;
  application_periods_text: string | null;
  application_via: string | null;
  tuition_details_text: string | null;
  semester_contribution_text: string | null;
  costs_of_living_text: string | null;
  funding_text: string | null;
  part_time_jobs_text: string | null;
  accommodation_text: string | null;
  career_services_text: string | null;
  support_text: string | null;
  contact_text: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  sections_json: string | null;
  english_proof_required: number | null;
  german_proof_required: number | null;
  ielts_evidence: string | null;
  aps_required: number;
  no_deadline: number | null;
  fetched_at: string | null;
  parsed_at: string | null;
}

export interface UpcomingDeadline {
  programme_id: number;
  deadline_date: string;
  intake_label: string | null;
  applicant_group: string | null;
  applicant_group_raw: string | null;
  semester: string | null;
  start_date: string | null;
  end_date?: string | null;
  source?: string;
}

export interface SavedProgramme {
  id: number;
  course_name: string;
  course_type_label: string | null;
  academy: string | null;
  city: string | null;
  subject: string | null;
  teaching_languages: string;
  duration: string | null;
  beginning: string | null;
  tuition_fees: string | null;
  ielts_overall: number | null;
  ielts_listening: number | null;
  ielts_reading: number | null;
  ielts_speaking: number | null;
  ielts_writing: number | null;
  ielts_subscores_stated: number | null;
  toefl_ibt_min: number | null;
  cefr_english: string | null;
  cefr_german: string | null;
  no_ielts_stated: number | null;
  no_deadline: number | null;
  gre_required: number;
  gmat_required: number;
  work_experience_required: number;
  uni_assist: number;
  website: string | null;
  deadlines: UpcomingDeadline[];
}

export interface TaxonomyOptions {
  levels: { course_type: number; label: string; count: number }[];
  subjectGroups: { id: number; name: string; count: number }[];
  fos: { id: number; name: string; subject_group_id: number; group_name: string }[];
  cities: { city: string; count: number }[];
}
