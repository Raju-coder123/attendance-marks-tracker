import React, { useState } from 'react';
import {
  GraduationCap,
  LogOut,
  CalendarCheck,
  Award,
  CheckCircle2,
  Clock,
  XCircle,
  ShieldAlert,
  AlertTriangle,
  Download,
  Trophy,
  BookOpen,
} from 'lucide-react';
import type {
  Assessment,
  AttendanceMap,
  AttendanceStatus,
  AuthUser,
  ClassRoom,
  MarksMap,
  Student,
} from '../types';
import {
  downloadCSV,
  formatShortDate,
  getClassAttendanceDates,
  getGradeBadgeStyle,
  getLetterGrade,
  getStudentAttendanceSummary,
  getStudentMarksSummary,
  makeAttendanceKey,
} from '../utils/analytics';

interface StudentPortalViewProps {
  user: AuthUser;
  classes: ClassRoom[];
  students: Student[];
  assessments: Assessment[];
  attendance: AttendanceMap;
  marks: MarksMap;
  onLogout: () => void;
}

const STATUS_BADGE: Record<
  AttendanceStatus,
  { label: string; badge: string; icon: React.ComponentType<{ className?: string }> }
> = {
  present: {
    label: 'Present',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    icon: CheckCircle2,
  },
  late: {
    label: 'Late',
    badge: 'bg-amber-50 text-amber-700 ring-amber-200',
    icon: Clock,
  },
  absent: {
    label: 'Absent',
    badge: 'bg-rose-50 text-rose-700 ring-rose-200',
    icon: XCircle,
  },
  excused: {
    label: 'Excused',
    badge: 'bg-sky-50 text-sky-700 ring-sky-200',
    icon: ShieldAlert,
  },
};

export const StudentPortalView: React.FC<StudentPortalViewProps> = ({
  user,
  classes,
  students,
  assessments,
  attendance,
  marks,
  onLogout,
}) => {
  // Match all student roster profiles linked to this account by email or rollNo
  const matchingProfiles = students.filter(
    (s) =>
      s.email.toLowerCase() === user.email.toLowerCase() ||
      (user.rollNo && s.rollNo.toLowerCase() === user.rollNo.toLowerCase())
  );

  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    matchingProfiles[0]?.id ?? ''
  );
  const [activeTab, setActiveTab] = useState<'overview' | 'attendance' | 'marks'>(
    'overview'
  );
  const [attFilter, setAttFilter] = useState<'all' | AttendanceStatus>('all');

  const activeProfile =
    matchingProfiles.find((p) => p.id === selectedProfileId) ?? matchingProfiles[0];
  const activeClass = activeProfile
    ? classes.find((c) => c.id === activeProfile.classId)
    : undefined;

  if (!activeProfile || !activeClass) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <GraduationCap className="mx-auto h-10 w-10 text-indigo-600" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            Welcome, {user.name}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            No class enrollment matched your email ({user.email}) or roll number. Ask your teacher to enroll you in a class.
          </p>
          <button
            onClick={onLogout}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const classExams = assessments
    .filter((a) => a.classId === activeClass.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  const attSummary = getStudentAttendanceSummary(
    attendance,
    activeClass.id,
    activeProfile.id
  );
  const marksSummary = getStudentMarksSummary(
    classExams,
    marks,
    activeProfile.id
  );

  // Compute student's class rank based on overall marks percentage
  const classmates = students.filter((s) => s.classId === activeClass.id);
  const rankedScores = classmates
    .map((s) => ({
      id: s.id,
      pct: getStudentMarksSummary(classExams, marks, s.id).percentage,
    }))
    .filter((item): item is { id: string; pct: number } => item.pct !== null)
    .sort((a, b) => b.pct - a.pct);
  const myRankIndex = rankedScores.findIndex((r) => r.id === activeProfile.id);

  // Attendance sessions
  const allDates = getClassAttendanceDates(attendance, activeClass.id)
    .slice()
    .reverse();

  const attendanceEntries = allDates
    .map((dt) => ({
      date: dt,
      status: attendance[makeAttendanceKey(activeClass.id, dt)]?.[
        activeProfile.id
      ],
    }))
    .filter((e): e is { date: string; status: AttendanceStatus } => Boolean(e.status));

  const filteredEntries =
    attFilter === 'all'
      ? attendanceEntries
      : attendanceEntries.filter((e) => e.status === attFilter);

  const isLowAtt =
    attSummary.percentage !== null &&
    attSummary.percentage < activeClass.minAttendancePct;

  // How many consecutive classes needed to reach minAttendancePct
  const classesNeededForTarget = (() => {
    if (!isLowAtt || attSummary.totalSessions === 0) return 0;
    const target = activeClass.minAttendancePct / 100;
    const attended = attSummary.present + attSummary.late;
    const total = attSummary.totalSessions;
    if (target >= 1) return 0;
    const needed = Math.ceil((target * total - attended) / (1 - target));
    return Math.max(1, needed);
  })();

  const handleExportMyReport = () => {
    const rows: string[][] = [
      ['Student Report Card', activeClass.code, activeClass.name],
      ['Name', activeProfile.name, `Roll #${activeProfile.rollNo}`],
      [
        'Overall Attendance',
        attSummary.percentage !== null ? `${attSummary.percentage}%` : 'N/A',
        `Target ${activeClass.minAttendancePct}%`,
      ],
      [
        'Overall Marks',
        marksSummary.percentage !== null ? `${marksSummary.percentage}%` : 'N/A',
        `Grade ${marksSummary.letterGrade}`,
      ],
      [],
      ['Assessment', 'Category', 'Date', 'Score', 'Max Marks', 'Grade', 'Remarks'],
      ...classExams.map((ex) => {
        const entry = marks[ex.id]?.[activeProfile.id];
        const sc = entry?.score ?? null;
        const pct = sc !== null ? (sc / ex.maxMarks) * 100 : null;
        return [
          ex.title,
          ex.category,
          ex.date,
          sc !== null ? String(sc) : 'Not graded',
          String(ex.maxMarks),
          getLetterGrade(pct),
          entry?.remarks ?? '',
        ];
      }),
    ];
    downloadCSV(`${activeProfile.rollNo}_report_card.csv`, rows);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-extrabold text-slate-900">
                  ClassPulse
                </span>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
                  Student Portal
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {activeProfile.name} • Roll #{activeProfile.rollNo}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {matchingProfiles.length > 1 && (
              <select
                value={activeProfile.id}
                onChange={(e) => setSelectedProfileId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                {matchingProfiles.map((p) => {
                  const c = classes.find((cls) => cls.id === p.classId);
                  return (
                    <option key={p.id} value={p.id}>
                      {c?.code} — {c?.name}
                    </option>
                  );
                })}
              </select>
            )}
            <button
              onClick={handleExportMyReport}
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              <Download className="h-3.5 w-3.5" />
              Report CSV
            </button>
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        {/* Welcome Hero */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-700 p-6 text-white shadow-sm sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-200">
              <span>{activeClass.code}</span>
              <span>•</span>
              <span>{activeClass.section}</span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold">
              Welcome back, {activeProfile.name}
            </h1>
            <p className="mt-1 text-sm text-indigo-100">
              {activeClass.name} • Instructor: {activeClass.teacher}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/15 px-4 py-2.5 backdrop-blur-xs ring-1 ring-white/20">
              <div className="text-[11px] uppercase tracking-wider text-indigo-200">
                Standing
              </div>
              <div className="mt-0.5 text-sm font-bold">
                {isLowAtt || (marksSummary.percentage !== null && marksSummary.percentage < 40)
                  ? 'Needs Attention'
                  : 'Good Standing'}
              </div>
            </div>
          </div>
        </div>

        {/* Low attendance alert */}
        {isLowAtt && (
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div className="text-xs sm:text-sm">
              <strong className="font-bold">Attendance Warning:</strong> Your current
              attendance is <strong>{attSummary.percentage}%</strong>, which is below
              the required <strong>{activeClass.minAttendancePct}%</strong>. Attend
              the next <strong>{classesNeededForTarget}</strong> consecutive session(s)
              without absence to get back on target.
            </div>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                My Attendance
              </span>
              <CalendarCheck className="h-4 w-4 text-indigo-500" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span
                className={`text-3xl font-bold ${
                  isLowAtt ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {attSummary.percentage !== null ? `${attSummary.percentage}%` : '—'}
              </span>
              <span className="text-xs text-slate-500">
                Target {activeClass.minAttendancePct}%
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {attSummary.present} Present • {attSummary.late} Late •{' '}
              {attSummary.absent} Absent
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Overall Score
              </span>
              <Award className="h-4 w-4 text-indigo-500" />
            </div>
            <div className="mt-3 flex items-center gap-2.5">
              <span className="text-3xl font-bold text-slate-900">
                {marksSummary.percentage !== null ? `${marksSummary.percentage}%` : '—'}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-bold ${getGradeBadgeStyle(
                  marksSummary.letterGrade
                )}`}
              >
                {marksSummary.letterGrade}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {marksSummary.totalObtained} / {marksSummary.totalMax} total marks
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Assessments Graded
              </span>
              <BookOpen className="h-4 w-4 text-sky-500" />
            </div>
            <div className="mt-3 text-3xl font-bold text-slate-900">
              {marksSummary.gradedCount} / {classExams.length}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Published in {activeClass.code}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Class Standing
              </span>
              <Trophy className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-3 text-3xl font-bold text-slate-900">
              {myRankIndex >= 0 ? `#${myRankIndex + 1}` : '—'}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {rankedScores.length > 0
                ? `Out of ${rankedScores.length} graded students`
                : 'No rankings available yet'}
            </p>
          </div>
        </div>

        {/* Sub Navigation */}
        <div className="inline-flex rounded-xl bg-white p-1 shadow-xs ring-1 ring-slate-200">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'attendance', label: `Attendance Log (${attendanceEntries.length})` },
            { id: 'marks', label: `Marks & Report Card (${classExams.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recent Marks */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Recent Assessment Scores
                </h3>
                <button
                  onClick={() => setActiveTab('marks')}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  View all →
                </button>
              </div>
              <div className="mt-4 space-y-3">
                {classExams.length === 0 ? (
                  <p className="text-xs text-slate-400">No assessments yet.</p>
                ) : (
                  classExams.map((ex) => {
                    const sc = marks[ex.id]?.[activeProfile.id]?.score ?? null;
                    const pct =
                      sc !== null ? Math.round((sc / ex.maxMarks) * 100) : 0;
                    const isFail = sc !== null && sc < ex.passMarks;
                    return (
                      <div key={ex.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">
                            {ex.title}
                          </span>
                          <span className="font-bold tabular-nums text-slate-700">
                            {sc !== null ? `${sc} / ${ex.maxMarks} (${pct}%)` : 'Pending'}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              sc === null
                                ? 'bg-slate-200'
                                : isFail
                                ? 'bg-rose-500'
                                : 'bg-indigo-500'
                            }`}
                            style={{ width: `${sc !== null ? pct : 0}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Recent Attendance */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Recent Attendance Sessions
                </h3>
                <button
                  onClick={() => setActiveTab('attendance')}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Full log →
                </button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {attendanceEntries.slice(0, 9).map(({ date, status }) => {
                  const meta = STATUS_BADGE[status];
                  const Icon = meta.icon;
                  return (
                    <div
                      key={date}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-slate-700">
                        {formatShortDate(date)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${meta.badge}`}
                      >
                        <Icon className="h-3 w-3" />
                        {meta.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'attendance' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h3 className="text-base font-bold text-slate-900">
                Complete Attendance History
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'present', 'late', 'absent', 'excused'] as const).map(
                  (f) => (
                    <button
                      key={f}
                      onClick={() => setAttFilter(f)}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize transition ${
                        attFilter === f
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {filteredEntries.length === 0 ? (
                <p className="col-span-full py-6 text-center text-sm text-slate-400">
                  No attendance entries match this filter.
                </p>
              ) : (
                filteredEntries.map(({ date, status }) => {
                  const meta = STATUS_BADGE[status];
                  const Icon = meta.icon;
                  return (
                    <div
                      key={date}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-800">
                          {formatShortDate(date)}
                        </div>
                        <div className="text-[11px] text-slate-400">{date}</div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${meta.badge}`}
                      >
                        <Icon className="h-3 w-3" />
                        {meta.label}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {activeTab === 'marks' && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  My Marks & Report Card
                </h3>
                <p className="text-xs text-slate-500">
                  Detailed score breakdown across all published assessments
                </p>
              </div>
              <button
                onClick={handleExportMyReport}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Assessment</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-right">Score</th>
                    <th className="px-5 py-3 text-right">Percentage</th>
                    <th className="px-5 py-3 text-center">Grade</th>
                    <th className="px-5 py-3">Teacher Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classExams.map((ex) => {
                    const entry = marks[ex.id]?.[activeProfile.id];
                    const score = entry?.score ?? null;
                    const pct =
                      score !== null
                        ? Math.round((score / ex.maxMarks) * 1000) / 10
                        : null;
                    const grade = getLetterGrade(pct);
                    const isFail = score !== null && score < ex.passMarks;

                    return (
                      <tr key={ex.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-slate-900">
                            {ex.title}
                          </div>
                          <div className="text-xs text-slate-400">
                            {ex.category} • Pass mark {ex.passMarks}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {formatShortDate(ex.date)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold tabular-nums">
                          {score !== null ? (
                            <span
                              className={isFail ? 'text-rose-600' : 'text-slate-900'}
                            >
                              {score} / {ex.maxMarks}
                            </span>
                          ) : (
                            <span className="text-slate-400">Pending</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-700">
                          {pct !== null ? `${pct}%` : '—'}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span
                            className={`inline-block rounded-md px-2.5 py-0.5 text-xs font-bold ${getGradeBadgeStyle(
                              grade
                            )}`}
                          >
                            {grade}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {entry?.remarks || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
