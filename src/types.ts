export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export type AssessmentCategory = 'Exam' | 'Quiz' | 'Assignment' | 'Lab';

export type AccentColor = 'indigo' | 'emerald' | 'sky' | 'amber' | 'rose';

export interface ClassRoom {
  id: string;
  code: string;
  name: string;
  section: string;
  teacher: string;
  minAttendancePct: number;
  accentColor: AccentColor;
}

export interface Student {
  id: string;
  classId: string;
  rollNo: string;
  name: string;
  email: string;
  guardianPhone?: string;
}

export interface Assessment {
  id: string;
  classId: string;
  title: string;
  category: AssessmentCategory;
  date: string; // YYYY-MM-DD
  maxMarks: number;
  passMarks: number;
}

export interface MarkEntry {
  score: number | null;
  remarks?: string;
}

// Keyed by `${classId}__${date}` -> studentId -> status
export type AttendanceMap = Record<string, Record<string, AttendanceStatus>>;

// Keyed by assessmentId -> studentId -> MarkEntry
export type MarksMap = Record<string, Record<string, MarkEntry>>;

export interface TrackerState {
  classes: ClassRoom[];
  students: Student[];
  assessments: Assessment[];
  attendance: AttendanceMap;
  marks: MarksMap;
  activeClassId: string;
}

export type ActiveTab = 'dashboard' | 'attendance' | 'marks' | 'students';

export type UserRole = 'teacher' | 'student';

export interface AuthUser {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  password: string;
  rollNo?: string;
  department?: string;
}

export interface AuthSession {
  userId: string;
}

