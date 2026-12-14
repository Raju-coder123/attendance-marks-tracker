import type {
  Assessment,
  AttendanceMap,
  AttendanceStatus,
  MarksMap,
  Student,
} from '../types';

export function makeAttendanceKey(classId: string, date: string): string {
  return `${classId}__${date}`;
}

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function shiftDateISO(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getClassAttendanceDates(
  attendance: AttendanceMap,
  classId: string
): string[] {
  const prefix = `${classId}__`;
  return Object.keys(attendance)
    .filter((k) => k.startsWith(prefix) && Object.keys(attendance[k]).length > 0)
    .map((k) => k.slice(prefix.length))
    .sort();
}

export interface StudentAttendanceSummary {
  present: number;
  late: number;
  absent: number;
  excused: number;
  totalSessions: number; // present + late + absent (excused does not penalize)
  percentage: number | null;
}

export function getStudentAttendanceSummary(
  attendance: AttendanceMap,
  classId: string,
  studentId: string
): StudentAttendanceSummary {
  const dates = getClassAttendanceDates(attendance, classId);
  let present = 0;
  let late = 0;
  let absent = 0;
  let excused = 0;

  for (const date of dates) {
    const status: AttendanceStatus | undefined =
      attendance[makeAttendanceKey(classId, date)]?.[studentId];
    if (status === 'present') present++;
    else if (status === 'late') late++;
    else if (status === 'absent') absent++;
    else if (status === 'excused') excused++;
  }

  const totalSessions = present + late + absent;
  const percentage =
    totalSessions > 0 ? Math.round(((present + late) / totalSessions) * 100) : null;

  return { present, late, absent, excused, totalSessions, percentage };
}

export interface StudentMarksSummary {
  gradedCount: number;
  totalMax: number;
  totalObtained: number;
  percentage: number | null;
  letterGrade: string;
}

export function getLetterGrade(pct: number | null): string {
  if (pct === null) return '—';
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 40) return 'D';
  return 'F';
}

export function getGradeBadgeStyle(grade: string): string {
  switch (grade) {
    case 'A+':
    case 'A':
      return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200';
    case 'B+':
    case 'B':
      return 'bg-sky-50 text-sky-700 ring-1 ring-sky-200';
    case 'C':
      return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200';
    case 'D':
      return 'bg-orange-50 text-orange-700 ring-1 ring-orange-200';
    case 'F':
      return 'bg-rose-50 text-rose-700 ring-1 ring-rose-200';
    default:
      return 'bg-slate-100 text-slate-500 ring-1 ring-slate-200';
  }
}

export function getStudentMarksSummary(
  assessments: Assessment[],
  marks: MarksMap,
  studentId: string
): StudentMarksSummary {
  let gradedCount = 0;
  let totalMax = 0;
  let totalObtained = 0;

  for (const exam of assessments) {
    const entry = marks[exam.id]?.[studentId];
    if (entry && entry.score !== null && !Number.isNaN(entry.score)) {
      gradedCount++;
      totalMax += exam.maxMarks;
      totalObtained += entry.score;
    }
  }

  const percentage =
    totalMax > 0 ? Math.round((totalObtained / totalMax) * 1000) / 10 : null;

  return {
    gradedCount,
    totalMax,
    totalObtained,
    percentage,
    letterGrade: getLetterGrade(percentage),
  };
}

export function getClassOverallStats(
  students: Student[],
  assessments: Assessment[],
  attendance: AttendanceMap,
  marks: MarksMap,
  classId: string,
  minAttendancePct: number
) {
  const classStudents = students.filter((s) => s.classId === classId);
  const classExams = assessments.filter((a) => a.classId === classId);

  let attPctSum = 0;
  let attPctCount = 0;
  let marksPctSum = 0;
  let marksPctCount = 0;
  let atRiskCount = 0;

  for (const s of classStudents) {
    const att = getStudentAttendanceSummary(attendance, classId, s.id);
    const mrk = getStudentMarksSummary(classExams, marks, s.id);

    if (att.percentage !== null) {
      attPctSum += att.percentage;
      attPctCount++;
    }
    if (mrk.percentage !== null) {
      marksPctSum += mrk.percentage;
      marksPctCount++;
    }

    const lowAtt = att.percentage !== null && att.percentage < minAttendancePct;
    const lowMrk = mrk.percentage !== null && mrk.percentage < 40;
    if (lowAtt || lowMrk) atRiskCount++;
  }

  return {
    studentCount: classStudents.length,
    examCount: classExams.length,
    avgAttendance: attPctCount > 0 ? Math.round(attPctSum / attPctCount) : null,
    avgMarks:
      marksPctCount > 0 ? Math.round((marksPctSum / marksPctCount) * 10) / 10 : null,
    atRiskCount,
  };
}

export function downloadCSV(filename: string, rows: string[][]): void {
  const escape = (val: string) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = rows.map((r) => r.map(escape).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
