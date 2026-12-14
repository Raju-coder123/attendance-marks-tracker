import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Download,
  Search,
  Award,
  FileSpreadsheet,
  Table2,
  Edit3,
  Check,
  X,
} from 'lucide-react';
import type {
  Assessment,
  AssessmentCategory,
  ClassRoom,
  MarksMap,
  Student,
} from '../types';
import {
  downloadCSV,
  formatShortDate,
  getGradeBadgeStyle,
  getLetterGrade,
  getStudentMarksSummary,
  getTodayISO,
} from '../utils/analytics';

interface MarksViewProps {
  classroom: ClassRoom;
  students: Student[];
  assessments: Assessment[];
  marks: MarksMap;
  onAddAssessment: (assessment: Omit<Assessment, 'id'>) => string;
  onUpdateAssessment: (id: string, patch: Partial<Omit<Assessment, 'id'>>) => void;
  onDeleteAssessment: (id: string) => void;
  onSetMark: (
    assessmentId: string,
    studentId: string,
    score: number | null,
    remarks?: string
  ) => void;
  onSelectStudent: (student: Student) => void;
}

const CATEGORIES: AssessmentCategory[] = ['Exam', 'Quiz', 'Assignment', 'Lab'];

export const MarksView: React.FC<MarksViewProps> = ({
  classroom,
  students,
  assessments,
  marks,
  onAddAssessment,
  onUpdateAssessment,
  onDeleteAssessment,
  onSetMark,
  onSelectStudent,
}) => {
  const classStudents = students
    .filter((s) => s.classId === classroom.id)
    .sort((a, b) => a.rollNo.localeCompare(b.rollNo));

  const classExams = assessments
    .filter((a) => a.classId === classroom.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  const [viewMode, setViewMode] = useState<'single' | 'matrix'>('single');
  const [selectedExamId, setSelectedExamId] = useState<string>(
    classExams[0]?.id ?? ''
  );
  const [search, setSearch] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);
  const [editingExam, setEditingExam] = useState<Assessment | null>(null);

  // Form state for new / edit assessment
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AssessmentCategory>('Exam');
  const [date, setDate] = useState(getTodayISO());
  const [maxMarks, setMaxMarks] = useState('100');
  const [passMarks, setPassMarks] = useState('40');

  useEffect(() => {
    if (!classExams.some((e) => e.id === selectedExamId)) {
      setSelectedExamId(classExams[0]?.id ?? '');
    }
  }, [classroom.id, classExams, selectedExamId]);

  const activeExam = classExams.find((e) => e.id === selectedExamId);

  const filteredStudents = classStudents.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.rollNo.toLowerCase().includes(search.toLowerCase())
  );

  const openCreateModal = () => {
    setEditingExam(null);
    setTitle('');
    setCategory('Exam');
    setDate(getTodayISO());
    setMaxMarks('100');
    setPassMarks('40');
    setShowNewModal(true);
  };

  const openEditModal = (exam: Assessment) => {
    setEditingExam(exam);
    setTitle(exam.title);
    setCategory(exam.category);
    setDate(exam.date);
    setMaxMarks(String(exam.maxMarks));
    setPassMarks(String(exam.passMarks));
    setShowNewModal(true);
  };

  const handleSaveAssessment = (e: React.FormEvent) => {
    e.preventDefault();
    const max = Math.max(1, Number(maxMarks) || 100);
    const pass = Math.min(max, Math.max(0, Number(passMarks) || 0));
    if (!title.trim()) return;

    if (editingExam) {
      onUpdateAssessment(editingExam.id, {
        title: title.trim(),
        category,
        date,
        maxMarks: max,
        passMarks: pass,
      });
    } else {
      const id = onAddAssessment({
        classId: classroom.id,
        title: title.trim(),
        category,
        date,
        maxMarks: max,
        passMarks: pass,
      });
      setSelectedExamId(id);
    }
    setShowNewModal(false);
  };

  const handleExportCSV = () => {
    const header = [
      'Roll No',
      'Student Name',
      ...classExams.map((ex) => `${ex.title} (/${ex.maxMarks})`),
      'Total Obtained',
      'Total Max',
      'Overall %',
      'Grade',
    ];
    const rows = classStudents.map((s) => {
      const summary = getStudentMarksSummary(classExams, marks, s.id);
      const scores = classExams.map((ex) => {
        const sc = marks[ex.id]?.[s.id]?.score;
        return sc !== null && sc !== undefined ? String(sc) : '';
      });
      return [
        s.rollNo,
        s.name,
        ...scores,
        String(summary.totalObtained),
        String(summary.totalMax),
        summary.percentage !== null ? `${summary.percentage}%` : 'N/A',
        summary.letterGrade,
      ];
    });
    downloadCSV(`${classroom.code}_marks_gradebook.csv`, [header, ...rows]);
  };

  // Single exam stats
  const examStats = (() => {
    if (!activeExam) return null;
    const scores = classStudents
      .map((s) => marks[activeExam.id]?.[s.id]?.score)
      .filter((v): v is number => v !== null && v !== undefined && !Number.isNaN(v));
    if (scores.length === 0) {
      return { graded: 0, avg: null, highest: null, passRate: null };
    }
    const sum = scores.reduce((a, b) => a + b, 0);
    const highest = Math.max(...scores);
    const passed = scores.filter((sc) => sc >= activeExam.passMarks).length;
    return {
      graded: scores.length,
      avg: Math.round((sum / scores.length) * 10) / 10,
      highest,
      passRate: Math.round((passed / scores.length) * 100),
    };
  })();

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              onClick={() => setViewMode('single')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'single'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Marks Entry
            </button>
            <button
              onClick={() => setViewMode('matrix')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'matrix'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Full Gradebook
            </button>
          </div>

          {viewMode === 'single' && classExams.length > 0 && (
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              {classExams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title} ({ex.category} • /{ex.maxMarks})
                </option>
              ))}
            </select>
          )}

          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            New Assessment
          </button>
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

      {classExams.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Award className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-bold text-slate-800">
            No assessments created yet
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Create an exam, quiz, assignment, or lab to start entering student marks.
          </p>
          <button
            onClick={openCreateModal}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create First Assessment
          </button>
        </div>
      ) : viewMode === 'single' && activeExam ? (
        <>
          {/* Active Exam Banner */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                  {activeExam.category}
                </span>
                <span className="text-xs text-slate-500">
                  {formatShortDate(activeExam.date)}
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs text-slate-600">
                  Max Marks: <strong>{activeExam.maxMarks}</strong> (Pass:{' '}
                  {activeExam.passMarks})
                </span>
              </div>
              <h3 className="mt-1.5 text-lg font-bold text-slate-900">
                {activeExam.title}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {examStats && (
                <div className="flex items-center gap-4 text-xs">
                  <div className="text-center">
                    <div className="text-slate-400">Graded</div>
                    <div className="font-bold text-slate-800">
                      {examStats.graded}/{classStudents.length}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-slate-400">Average</div>
                    <div className="font-bold text-slate-800">
                      {examStats.avg !== null
                        ? `${examStats.avg}/${activeExam.maxMarks}`
                        : '—'}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-slate-400">Highest</div>
                    <div className="font-bold text-emerald-600">
                      {examStats.highest !== null ? examStats.highest : '—'}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-slate-400">Pass Rate</div>
                    <div className="font-bold text-indigo-600">
                      {examStats.passRate !== null ? `${examStats.passRate}%` : '—'}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-1 border-l border-slate-200 pl-3">
                <button
                  onClick={() => openEditModal(activeExam)}
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  title="Edit assessment"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        `Delete "${activeExam.title}" and all its marks?`
                      )
                    ) {
                      onDeleteAssessment(activeExam.id);
                    }
                  }}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  title="Delete assessment"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Marks Entry Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Student</th>
                    <th className="px-5 py-3 w-44">
                      Score (out of {activeExam.maxMarks})
                    </th>
                    <th className="px-5 py-3 text-center">Percentage</th>
                    <th className="px-5 py-3 text-center">Grade</th>
                    <th className="px-5 py-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((student) => {
                    const entry = marks[activeExam.id]?.[student.id];
                    const score = entry?.score ?? null;
                    const pct =
                      score !== null
                        ? Math.round((score / activeExam.maxMarks) * 1000) / 10
                        : null;
                    const grade = getLetterGrade(pct);
                    const isFail =
                      score !== null && score < activeExam.passMarks;

                    return (
                      <tr key={student.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3">
                          <button
                            onClick={() => onSelectStudent(student)}
                            className="font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {student.name}
                          </button>
                          <div className="text-xs text-slate-400">
                            #{student.rollNo}
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              max={activeExam.maxMarks}
                              step="0.5"
                              value={score === null ? '' : score}
                              placeholder="—"
                              onChange={(e) => {
                                const raw = e.target.value;
                                if (raw === '') {
                                  onSetMark(activeExam.id, student.id, null);
                                  return;
                                }
                                const num = Number(raw);
                                if (!Number.isNaN(num)) {
                                  const clamped = Math.min(
                                    activeExam.maxMarks,
                                    Math.max(0, num)
                                  );
                                  onSetMark(activeExam.id, student.id, clamped);
                                }
                              }}
                              className={`w-24 rounded-lg border px-3 py-1.5 text-sm font-semibold tabular-nums focus:outline-none ${
                                isFail
                                  ? 'border-rose-300 bg-rose-50/50 text-rose-700 focus:border-rose-500'
                                  : 'border-slate-200 bg-white text-slate-900 focus:border-indigo-500'
                              }`}
                            />
                            <span className="text-xs text-slate-400">
                              / {activeExam.maxMarks}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-center font-semibold tabular-nums">
                          {pct !== null ? (
                            <span
                              className={
                                isFail ? 'text-rose-600' : 'text-slate-700'
                              }
                            >
                              {pct}%
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-center">
                          <span
                            className={`inline-block rounded-md px-2.5 py-0.5 text-xs font-bold ${getGradeBadgeStyle(
                              grade
                            )}`}
                          >
                            {grade}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <input
                            type="text"
                            value={entry?.remarks ?? ''}
                            placeholder="Optional note..."
                            onChange={(e) =>
                              onSetMark(
                                activeExam.id,
                                student.id,
                                score,
                                e.target.value
                              )
                            }
                            className="w-full min-w-[160px] rounded-lg border border-transparent bg-transparent px-2.5 py-1 text-xs text-slate-700 placeholder:text-slate-300 hover:border-slate-200 focus:border-indigo-400 focus:bg-white focus:outline-none"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Full Gradebook Matrix */
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="sticky left-0 z-10 bg-slate-50 px-4 py-3">
                    Student
                  </th>
                  {classExams.map((ex) => (
                    <th
                      key={ex.id}
                      onClick={() => {
                        setSelectedExamId(ex.id);
                        setViewMode('single');
                      }}
                      className="cursor-pointer px-3 py-3 text-right whitespace-nowrap hover:text-indigo-600"
                      title="Click to edit scores for this assessment"
                    >
                      <div>{ex.title}</div>
                      <div className="text-[10px] font-normal text-slate-400">
                        /{ex.maxMarks} • {formatShortDate(ex.date)}
                      </div>
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Overall %</th>
                  <th className="px-4 py-3 text-center">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => {
                  const summary = getStudentMarksSummary(
                    classExams,
                    marks,
                    student.id
                  );
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70">
                      <td className="sticky left-0 z-10 bg-white px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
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
                      {classExams.map((ex) => {
                        const sc = marks[ex.id]?.[student.id]?.score ?? null;
                        const isFail = sc !== null && sc < ex.passMarks;
                        return (
                          <td
                            key={ex.id}
                            className={`px-3 py-3 text-right font-semibold tabular-nums ${
                              sc === null
                                ? 'text-slate-300'
                                : isFail
                                ? 'text-rose-600'
                                : 'text-slate-700'
                            }`}
                          >
                            {sc !== null ? sc : '—'}
                          </td>
                        );
                      })}
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-700">
                        {summary.gradedCount > 0
                          ? `${summary.totalObtained}/${summary.totalMax}`
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-900">
                        {summary.percentage !== null ? `${summary.percentage}%` : '—'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${getGradeBadgeStyle(
                            summary.letterGrade
                          )}`}
                        >
                          {summary.letterGrade}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Assessment Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
          onClick={() => setShowNewModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingExam ? 'Edit Assessment' : 'New Assessment'}
              </h3>
              <button
                onClick={() => setShowNewModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAssessment} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Assessment Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Midterm Examination"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as AssessmentCategory)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Max Marks
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={maxMarks}
                    onChange={(e) => setMaxMarks(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Pass Marks
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={passMarks}
                    onChange={(e) => setPassMarks(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Check className="h-3.5 w-3.5" />
                  {editingExam ? 'Save Changes' : 'Create Assessment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
