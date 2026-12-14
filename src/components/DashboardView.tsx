import React from 'react';
import {
  Users,
  CalendarCheck,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  Award,
  ClipboardCheck,
  FileSpreadsheet,
} from 'lucide-react';
import type {
  ActiveTab,
  Assessment,
  AttendanceMap,
  ClassRoom,
  MarksMap,
  Student,
} from '../types';
import {
  formatShortDate,
  getClassAttendanceDates,
  getClassOverallStats,
  getGradeBadgeStyle,
  getStudentAttendanceSummary,
  getStudentMarksSummary,
  makeAttendanceKey,
} from '../utils/analytics';

interface DashboardViewProps {
  classroom: ClassRoom;
  students: Student[];
  assessments: Assessment[];
  attendance: AttendanceMap;
  marks: MarksMap;
  onNavigate: (tab: ActiveTab) => void;
  onSelectStudent: (student: Student) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  classroom,
  students,
  assessments,
  attendance,
  marks,
  onNavigate,
  onSelectStudent,
}) => {
  const classStudents = students.filter((s) => s.classId === classroom.id);
  const classExams = assessments.filter((a) => a.classId === classroom.id);

  const stats = getClassOverallStats(
    students,
    assessments,
    attendance,
    marks,
    classroom.id,
    classroom.minAttendancePct
  );

  // Recent attendance dates for trend bars
  const dates = getClassAttendanceDates(attendance, classroom.id).slice(-8);
  const dailyBreakdown = dates.map((dt) => {
    const rec = attendance[makeAttendanceKey(classroom.id, dt)] ?? {};
    let present = 0;
    let late = 0;
    let absent = 0;
    let total = 0;
    for (const s of classStudents) {
      const st = rec[s.id];
      if (!st) continue;
      if (st === 'present') {
        present++;
        total++;
      } else if (st === 'late') {
        late++;
        total++;
      } else if (st === 'absent') {
        absent++;
        total++;
      }
    }
    const pct = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { date: dt, present, late, absent, total, pct };
  });

  // Grade distribution across students
  const gradeBuckets: Record<string, number> = {
    'A+ / A': 0,
    'B+ / B': 0,
    C: 0,
    D: 0,
    F: 0,
  };
  let topStudent: { student: Student; pct: number; grade: string } | null = null;

  const atRiskStudents: {
    student: Student;
    attPct: number | null;
    marksPct: number | null;
    reasons: string[];
  }[] = [];

  for (const s of classStudents) {
    const att = getStudentAttendanceSummary(attendance, classroom.id, s.id);
    const mrk = getStudentMarksSummary(classExams, marks, s.id);

    if (mrk.percentage !== null) {
      if (mrk.letterGrade === 'A+' || mrk.letterGrade === 'A') gradeBuckets['A+ / A']++;
      else if (mrk.letterGrade === 'B+' || mrk.letterGrade === 'B') gradeBuckets['B+ / B']++;
      else if (mrk.letterGrade === 'C') gradeBuckets.C++;
      else if (mrk.letterGrade === 'D') gradeBuckets.D++;
      else if (mrk.letterGrade === 'F') gradeBuckets.F++;

      if (!topStudent || mrk.percentage > topStudent.pct) {
        topStudent = { student: s, pct: mrk.percentage, grade: mrk.letterGrade };
      }
    }

    const reasons: string[] = [];
    if (att.percentage !== null && att.percentage < classroom.minAttendancePct) {
      reasons.push(`Low Attendance (${att.percentage}%)`);
    }
    if (mrk.percentage !== null && mrk.percentage < 40) {
      reasons.push(`Low Marks (${mrk.percentage}%)`);
    }
    if (reasons.length > 0) {
      atRiskStudents.push({
        student: s,
        attPct: att.percentage,
        marksPct: mrk.percentage,
        reasons,
      });
    }
  }

  const maxBucket = Math.max(1, ...Object.values(gradeBuckets));

  return (
    <div className="space-y-6">
      {/* Quick action banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-600 to-indigo-700 p-6 text-white shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-200">
            <span>{classroom.code}</span>
            <span>•</span>
            <span>{classroom.section}</span>
          </div>
          <h2 className="mt-1 text-xl font-bold sm:text-2xl">{classroom.name}</h2>
          <p className="mt-1 text-sm text-indigo-100">
            Instructor: {classroom.teacher} • Minimum attendance target:{' '}
            <span className="font-semibold text-white">
              {classroom.minAttendancePct}%
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => onNavigate('attendance')}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
          >
            <ClipboardCheck className="h-4 w-4" />
            Take Attendance
          </button>
          <button
            onClick={() => onNavigate('marks')}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-500/40 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 transition hover:bg-indigo-500/60"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Enter Marks
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Enrolled Students
            </span>
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">
            {stats.studentCount}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Active in {classroom.section}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Avg. Attendance
            </span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CalendarCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">
              {stats.avgAttendance !== null ? `${stats.avgAttendance}%` : '—'}
            </span>
            {stats.avgAttendance !== null && (
              <span
                className={`text-xs font-semibold ${
                  stats.avgAttendance >= classroom.minAttendancePct
                    ? 'text-emerald-600'
                    : 'text-rose-600'
                }`}
              >
                {stats.avgAttendance >= classroom.minAttendancePct
                  ? 'On target'
                  : 'Below target'}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Across {dates.length} recorded session(s)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Class Avg. Marks
            </span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">
            {stats.avgMarks !== null ? `${stats.avgMarks}%` : '—'}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Across {stats.examCount} assessment(s)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              At-Risk Students
            </span>
            <div
              className={`rounded-lg p-2 ${
                stats.atRiskCount > 0
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div
            className={`mt-3 text-3xl font-bold ${
              stats.atRiskCount > 0 ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {stats.atRiskCount}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            &lt;{classroom.minAttendancePct}% attendance or &lt;40% marks
          </p>
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Attendance Trend */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Recent Attendance Trend
              </h3>
              <p className="text-xs text-slate-500">
                Session-by-session attendance rate (Present + Late)
              </p>
            </div>
            <button
              onClick={() => onNavigate('attendance')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View register
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {dailyBreakdown.length === 0 ? (
            <div className="mt-6 flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400">
              No attendance sessions recorded yet.
            </div>
          ) : (
            <div className="mt-6 flex h-48 items-end gap-3 pt-4">
              {dailyBreakdown.map((d) => (
                <div
                  key={d.date}
                  className="group flex flex-1 flex-col items-center gap-2"
                >
                  <span className="text-[11px] font-semibold text-slate-600">
                    {d.pct}%
                  </span>
                  <div className="relative flex h-32 w-full max-w-[42px] items-end overflow-hidden rounded-lg bg-slate-100">
                    <div
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        d.pct >= classroom.minAttendancePct
                          ? 'bg-indigo-500 group-hover:bg-indigo-600'
                          : 'bg-rose-400 group-hover:bg-rose-500'
                      }`}
                      style={{ height: `${Math.max(6, d.pct)}%` }}
                      title={`${formatShortDate(d.date)}: ${d.present} Present, ${d.late} Late, ${d.absent} Absent`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">
                    {formatShortDate(d.date)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Grade Distribution */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Grade Distribution
              </h3>
              <p className="text-xs text-slate-500">
                Overall student standings across graded exams
              </p>
            </div>
            <button
              onClick={() => onNavigate('marks')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Gradebook
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-5 space-y-3">
            {Object.entries(gradeBuckets).map(([label, count]) => {
              const barColor =
                label === 'A+ / A'
                  ? 'bg-emerald-500'
                  : label === 'B+ / B'
                  ? 'bg-sky-500'
                  : label === 'C'
                  ? 'bg-amber-500'
                  : label === 'D'
                  ? 'bg-orange-500'
                  : 'bg-rose-500';
              const widthPct = Math.round((count / maxBucket) * 100);
              return (
                <div key={label} className="flex items-center gap-3 text-xs">
                  <span className="w-14 font-semibold text-slate-600">{label}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${count > 0 ? Math.max(8, widthPct) : 0}%` }}
                    />
                  </div>
                  <span className="w-6 text-right font-bold tabular-nums text-slate-700">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>

          {topStudent && (
            <button
              onClick={() => onSelectStudent(topStudent!.student)}
              className="mt-5 flex w-full items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 text-left transition hover:bg-emerald-50"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-emerald-600 p-2 text-white">
                  <Award className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                    Top Performer
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {topStudent.student.name}
                  </div>
                </div>
              </div>
              <span
                className={`rounded-md px-2.5 py-1 text-xs font-bold ${getGradeBadgeStyle(
                  topStudent.grade
                )}`}
              >
                {topStudent.pct}% ({topStudent.grade})
              </span>
            </button>
          )}
        </div>
      </div>

      {/* At-Risk Watchlist */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Attention Needed — At-Risk Watchlist
            </h3>
            <p className="text-xs text-slate-500">
              Students falling below {classroom.minAttendancePct}% attendance or 40% marks
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
            {atRiskStudents.length} flagged
          </span>
        </div>

        {atRiskStudents.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            All students in {classroom.code} are currently meeting attendance and passing benchmarks!
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {atRiskStudents.map(({ student, attPct, marksPct, reasons }) => (
              <div
                key={student.id}
                onClick={() => onSelectStudent(student)}
                className="flex cursor-pointer flex-col justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {student.name}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500">
                      #{student.rollNo}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {reasons.map((r) => (
                      <span
                        key={r}
                        className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span>
                    Attendance:{' '}
                    <strong className="text-slate-800">
                      {attPct !== null ? `${attPct}%` : '—'}
                    </strong>
                  </span>
                  <span>
                    Marks:{' '}
                    <strong className="text-slate-800">
                      {marksPct !== null ? `${marksPct}%` : '—'}
                    </strong>
                  </span>
                  <span className="font-semibold text-indigo-600">View Report →</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
