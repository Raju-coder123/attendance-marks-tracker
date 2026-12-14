import React from 'react';
import {
  X,
  Mail,
  Phone,
  CheckCircle2,
  Clock,
  XCircle,
  ShieldAlert,
  Award,
  Calendar,
} from 'lucide-react';
import type {
  Assessment,
  AttendanceMap,
  AttendanceStatus,
  ClassRoom,
  MarksMap,
  Student,
} from '../types';
import {
  formatShortDate,
  getClassAttendanceDates,
  getGradeBadgeStyle,
  getLetterGrade,
  getStudentAttendanceSummary,
  getStudentMarksSummary,
  makeAttendanceKey,
} from '../utils/analytics';

interface StudentReportModalProps {
  student: Student | null;
  classroom: ClassRoom | undefined;
  assessments: Assessment[];
  attendance: AttendanceMap;
  marks: MarksMap;
  onClose: () => void;
}

const STATUS_META: Record<
  AttendanceStatus,
  { label: string; badge: string; dot: string }
> = {
  present: {
    label: 'Present',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
  },
  late: {
    label: 'Late',
    badge: 'bg-amber-50 text-amber-700 ring-amber-200',
    dot: 'bg-amber-500',
  },
  absent: {
    label: 'Absent',
    badge: 'bg-rose-50 text-rose-700 ring-rose-200',
    dot: 'bg-rose-500',
  },
  excused: {
    label: 'Excused',
    badge: 'bg-sky-50 text-sky-700 ring-sky-200',
    dot: 'bg-sky-500',
  },
};

export const StudentReportModal: React.FC<StudentReportModalProps> = ({
  student,
  classroom,
  assessments,
  attendance,
  marks,
  onClose,
}) => {
  if (!student || !classroom) return null;

  const classExams = assessments
    .filter((a) => a.classId === classroom.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  const attSummary = getStudentAttendanceSummary(
    attendance,
    classroom.id,
    student.id
  );
  const marksSummary = getStudentMarksSummary(classExams, marks, student.id);
  const dates = getClassAttendanceDates(attendance, classroom.id)
    .slice()
    .reverse();

  const initials = student.name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const isLowAtt =
    attSummary.percentage !== null &&
    attSummary.percentage < classroom.minAttendancePct;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-base font-bold text-white shadow-sm">
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {student.name}
                </h2>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                  #{student.rollNo}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                {classroom.code} — {classroom.name} ({classroom.section})
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {student.email}
                </span>
                {student.guardianPhone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {student.guardianPhone}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close report card"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Attendance Rate
                </span>
                <Calendar className="h-4 w-4 text-indigo-500" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  className={`text-2xl font-bold ${
                    isLowAtt ? 'text-rose-600' : 'text-slate-900'
                  }`}
                >
                  {attSummary.percentage !== null ? `${attSummary.percentage}%` : '—'}
                </span>
                <span className="text-xs text-slate-500">
                  Target {classroom.minAttendancePct}%
                </span>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-1 text-center text-[11px]">
                <div className="rounded bg-emerald-50 py-1 font-medium text-emerald-700">
                  P: {attSummary.present}
                </div>
                <div className="rounded bg-amber-50 py-1 font-medium text-amber-700">
                  L: {attSummary.late}
                </div>
                <div className="rounded bg-rose-50 py-1 font-medium text-rose-700">
                  A: {attSummary.absent}
                </div>
                <div className="rounded bg-sky-50 py-1 font-medium text-sky-700">
                  E: {attSummary.excused}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Overall Marks
                </span>
                <Award className="h-4 w-4 text-indigo-500" />
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                <span className="text-2xl font-bold text-slate-900">
                  {marksSummary.percentage !== null ? `${marksSummary.percentage}%` : '—'}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-bold ${getGradeBadgeStyle(
                    marksSummary.letterGrade
                  )}`}
                >
                  Grade {marksSummary.letterGrade}
                </span>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                {marksSummary.gradedCount > 0
                  ? `${marksSummary.totalObtained} / ${marksSummary.totalMax} marks across ${marksSummary.gradedCount} assessment(s)`
                  : 'No graded assessments yet'}
              </p>
            </div>
          </div>

          {/* Assessments breakdown */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-slate-900">
              Assessments & Marks
            </h3>
            {classExams.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                No assessments created for this class yet.
              </p>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Assessment</th>
                      <th className="px-4 py-2.5 text-right">Score</th>
                      <th className="px-4 py-2.5 text-right">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {classExams.map((exam) => {
                      const entry = marks[exam.id]?.[student.id];
                      const score = entry?.score ?? null;
                      const pct =
                        score !== null
                          ? Math.round((score / exam.maxMarks) * 1000) / 10
                          : null;
                      const grade = getLetterGrade(pct);
                      const isFail = score !== null && score < exam.passMarks;

                      return (
                        <tr key={exam.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-800">
                              {exam.title}
                            </div>
                            <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                              <span>{exam.category}</span>
                              <span>•</span>
                              <span>{formatShortDate(exam.date)}</span>
                              {entry?.remarks && (
                                <>
                                  <span>•</span>
                                  <span className="italic text-slate-500">
                                    "{entry.remarks}"
                                  </span>
                                </>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums">
                            {score !== null ? (
                              <span
                                className={isFail ? 'text-rose-600' : 'text-slate-800'}
                              >
                                {score} / {exam.maxMarks}
                              </span>
                            ) : (
                              <span className="text-slate-400">Not graded</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span
                              className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${getGradeBadgeStyle(
                                grade
                              )}`}
                            >
                              {grade}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Attendance Log */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-slate-900">
              Attendance Log ({dates.length} sessions)
            </h3>
            {dates.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                No attendance sessions recorded yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {dates.map((dt) => {
                  const st =
                    attendance[makeAttendanceKey(classroom.id, dt)]?.[student.id];
                  const meta = st ? STATUS_META[st] : null;
                  return (
                    <div
                      key={dt}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-slate-700">
                        {formatShortDate(dt)}
                      </span>
                      {meta ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${meta.badge}`}
                        >
                          {st === 'present' && <CheckCircle2 className="h-3 w-3" />}
                          {st === 'late' && <Clock className="h-3 w-3" />}
                          {st === 'absent' && <XCircle className="h-3 w-3" />}
                          {st === 'excused' && <ShieldAlert className="h-3 w-3" />}
                          {meta.label}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
