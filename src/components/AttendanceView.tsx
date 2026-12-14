import React, { useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  XCircle,
  ShieldAlert,
  Download,
  Search,
  CheckCheck,
  Trash2,
  Grid3X3,
  ListChecks,
} from 'lucide-react';
import type {
  AttendanceMap,
  AttendanceStatus,
  ClassRoom,
  Student,
} from '../types';
import {
  downloadCSV,
  formatShortDate,
  getClassAttendanceDates,
  getStudentAttendanceSummary,
  getTodayISO,
  makeAttendanceKey,
  shiftDateISO,
} from '../utils/analytics';

interface AttendanceViewProps {
  classroom: ClassRoom;
  students: Student[];
  attendance: AttendanceMap;
  onSetStatus: (
    classId: string,
    date: string,
    studentId: string,
    status: AttendanceStatus | null
  ) => void;
  onBulkSet: (
    classId: string,
    date: string,
    studentIds: string[],
    status: AttendanceStatus | null
  ) => void;
  onSelectStudent: (student: Student) => void;
}

const STATUS_BUTTONS: {
  value: AttendanceStatus;
  label: string;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
  badgeClass: string;
}[] = [
  {
    value: 'present',
    label: 'Present',
    short: 'P',
    icon: CheckCircle2,
    activeClass: 'bg-emerald-600 text-white shadow-xs ring-emerald-600',
    badgeClass: 'bg-emerald-100 text-emerald-700',
  },
  {
    value: 'late',
    label: 'Late',
    short: 'L',
    icon: Clock,
    activeClass: 'bg-amber-500 text-white shadow-xs ring-amber-500',
    badgeClass: 'bg-amber-100 text-amber-700',
  },
  {
    value: 'absent',
    label: 'Absent',
    short: 'A',
    icon: XCircle,
    activeClass: 'bg-rose-600 text-white shadow-xs ring-rose-600',
    badgeClass: 'bg-rose-100 text-rose-700',
  },
  {
    value: 'excused',
    label: 'Excused',
    short: 'E',
    icon: ShieldAlert,
    activeClass: 'bg-sky-600 text-white shadow-xs ring-sky-600',
    badgeClass: 'bg-sky-100 text-sky-700',
  },
];

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  classroom,
  students,
  attendance,
  onSetStatus,
  onBulkSet,
  onSelectStudent,
}) => {
  const [mode, setMode] = useState<'daily' | 'matrix'>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayISO());
  const [search, setSearch] = useState('');

  const classStudents = students
    .filter((s) => s.classId === classroom.id)
    .sort((a, b) => a.rollNo.localeCompare(b.rollNo));

  const filteredStudents = classStudents.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.rollNo.toLowerCase().includes(search.toLowerCase())
  );

  const dayKey = makeAttendanceKey(classroom.id, selectedDate);
  const dayRecord = attendance[dayKey] ?? {};

  let presentCount = 0;
  let lateCount = 0;
  let absentCount = 0;
  let excusedCount = 0;
  for (const s of classStudents) {
    const st = dayRecord[s.id];
    if (st === 'present') presentCount++;
    else if (st === 'late') lateCount++;
    else if (st === 'absent') absentCount++;
    else if (st === 'excused') excusedCount++;
  }
  const markedCount = presentCount + lateCount + absentCount + excusedCount;

  const allDates = getClassAttendanceDates(attendance, classroom.id);

  const handleExportCSV = () => {
    const datesToExport = allDates.length > 0 ? allDates : [selectedDate];
    const header = [
      'Roll No',
      'Student Name',
      ...datesToExport,
      'Present',
      'Late',
      'Absent',
      'Excused',
      'Attendance %',
    ];
    const rows = classStudents.map((s) => {
      const summary = getStudentAttendanceSummary(attendance, classroom.id, s.id);
      const dayCols = datesToExport.map(
        (dt) => attendance[makeAttendanceKey(classroom.id, dt)]?.[s.id] ?? ''
      );
      return [
        s.rollNo,
        s.name,
        ...dayCols,
        String(summary.present),
        String(summary.late),
        String(summary.absent),
        String(summary.excused),
        summary.percentage !== null ? `${summary.percentage}%` : 'N/A',
      ];
    });
    downloadCSV(`${classroom.code}_attendance.csv`, [header, ...rows]);
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              onClick={() => setMode('daily')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'daily'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListChecks className="h-3.5 w-3.5" />
              Daily Register
            </button>
            <button
              onClick={() => setMode('matrix')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'matrix'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              History Matrix ({allDates.length})
            </button>
          </div>

          {mode === 'daily' && (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setSelectedDate(shiftDateISO(selectedDate, -1))}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50"
                title="Previous day"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="relative flex items-center">
                <Calendar className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-9 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <button
                onClick={() => setSelectedDate(shiftDateISO(selectedDate, 1))}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50"
                title="Next day"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => setSelectedDate(getTodayISO())}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Today
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student..."
              className="w-44 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-52"
            />
          </div>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {mode === 'daily' ? (
        <>
          {/* Day Stats & Bulk Actions */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-semibold text-slate-700">
                Marked: {markedCount} / {classStudents.length}
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                Present: {presentCount}
              </span>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700">
                Late: {lateCount}
              </span>
              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-700">
                Absent: {absentCount}
              </span>
              <span className="rounded-full bg-sky-50 px-2.5 py-0.5 font-semibold text-sky-700">
                Excused: {excusedCount}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() =>
                  onBulkSet(
                    classroom.id,
                    selectedDate,
                    classStudents.map((s) => s.id),
                    'present'
                  )
                }
                disabled={classStudents.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-100 disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark All Present
              </button>
              <button
                onClick={() =>
                  onBulkSet(
                    classroom.id,
                    selectedDate,
                    classStudents.map((s) => s.id),
                    'absent'
                  )
                }
                disabled={classStudents.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-100 disabled:opacity-50"
              >
                Mark All Absent
              </button>
              {markedCount > 0 && (
                <button
                  onClick={() =>
                    onBulkSet(
                      classroom.id,
                      selectedDate,
                      classStudents.map((s) => s.id),
                      null
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Daily Student List */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            {filteredStudents.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                {classStudents.length === 0
                  ? 'No students enrolled in this class yet. Add students in the Students & Classes tab.'
                  : 'No matching students found.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredStudents.map((student) => {
                  const currentStatus = dayRecord[student.id];
                  const summary = getStudentAttendanceSummary(
                    attendance,
                    classroom.id,
                    student.id
                  );
                  const lowAtt =
                    summary.percentage !== null &&
                    summary.percentage < classroom.minAttendancePct;

                  return (
                    <div
                      key={student.id}
                      className="flex flex-col justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50/70 md:flex-row md:items-center"
                    >
                      <div className="flex items-center gap-3.5">
                        <button
                          onClick={() => onSelectStudent(student)}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
                        >
                          {student.name
                            .split(' ')
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join('')
                            .toUpperCase()}
                        </button>
                        <div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => onSelectStudent(student)}
                              className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
                            >
                              {student.name}
                            </button>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500">
                              #{student.rollNo}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                            <span>Overall:</span>
                            <span
                              className={`font-semibold ${
                                summary.percentage === null
                                  ? 'text-slate-400'
                                  : lowAtt
                                  ? 'text-rose-600'
                                  : 'text-emerald-600'
                              }`}
                            >
                              {summary.percentage !== null
                                ? `${summary.percentage}%`
                                : 'No history'}
                            </span>
                            {summary.totalSessions > 0 && (
                              <span className="text-slate-400">
                                ({summary.present + summary.late}/{summary.totalSessions})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {STATUS_BUTTONS.map((btn) => {
                          const Icon = btn.icon;
                          const isActive = currentStatus === btn.value;
                          return (
                            <button
                              key={btn.value}
                              onClick={() =>
                                onSetStatus(
                                  classroom.id,
                                  selectedDate,
                                  student.id,
                                  isActive ? null : btn.value
                                )
                              }
                              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                                isActive
                                  ? btn.activeClass
                                  : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" />
                              {btn.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : (
        /* History Matrix View */
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          {allDates.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No attendance sessions recorded yet. Switch to Daily Register to mark attendance.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="sticky left-0 z-10 bg-slate-50 px-4 py-3">
                      Student
                    </th>
                    {allDates.map((dt) => (
                      <th
                        key={dt}
                        className="cursor-pointer px-3 py-3 text-center whitespace-nowrap hover:text-indigo-600"
                        onClick={() => {
                          setSelectedDate(dt);
                          setMode('daily');
                        }}
                        title="Click to edit this date"
                      >
                        {formatShortDate(dt)}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((student) => {
                    const summary = getStudentAttendanceSummary(
                      attendance,
                      classroom.id,
                      student.id
                    );
                    const lowAtt =
                      summary.percentage !== null &&
                      summary.percentage < classroom.minAttendancePct;
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/70">
                        <td className="sticky left-0 z-10 bg-white px-4 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                          <button
                            onClick={() => onSelectStudent(student)}
                            className="hover:text-indigo-600"
                          >
                            {student.name}
                          </button>
                          <span className="ml-1.5 text-[11px] text-slate-400">
                            #{student.rollNo}
                          </span>
                        </td>
                        {allDates.map((dt) => {
                          const st =
                            attendance[makeAttendanceKey(classroom.id, dt)]?.[
                              student.id
                            ];
                          const meta = STATUS_BUTTONS.find((b) => b.value === st);
                          return (
                            <td key={dt} className="px-3 py-2.5 text-center">
                              {meta ? (
                                <span
                                  className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold ${meta.badgeClass}`}
                                  title={meta.label}
                                >
                                  {meta.short}
                                </span>
                              ) : (
                                <span className="text-slate-300">·</span>
                              )}
                            </td>
                          );
                        })}
                        <td className="px-4 py-2.5 text-right font-bold tabular-nums">
                          <span
                            className={
                              summary.percentage === null
                                ? 'text-slate-400'
                                : lowAtt
                                ? 'text-rose-600'
                                : 'text-emerald-600'
                            }
                          >
                            {summary.percentage !== null
                              ? `${summary.percentage}%`
                              : '—'}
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
      )}
    </div>
  );
};
