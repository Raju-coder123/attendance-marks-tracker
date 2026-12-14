import React, { useState } from 'react';
import {
  UserPlus,
  BookPlus,
  Trash2,
  Edit3,
  Search,
  Upload,
  X,
  Check,
  Users,
  GraduationCap,
} from 'lucide-react';
import type {
  AccentColor,
  Assessment,
  AttendanceMap,
  ClassRoom,
  MarksMap,
  Student,
} from '../types';
import {
  getGradeBadgeStyle,
  getStudentAttendanceSummary,
  getStudentMarksSummary,
} from '../utils/analytics';

interface StudentsClassesViewProps {
  classes: ClassRoom[];
  activeClass: ClassRoom;
  students: Student[];
  assessments: Assessment[];
  attendance: AttendanceMap;
  marks: MarksMap;
  onSelectClass: (id: string) => void;
  onAddClass: (cls: Omit<ClassRoom, 'id'>) => string;
  onUpdateClass: (id: string, patch: Partial<Omit<ClassRoom, 'id'>>) => void;
  onDeleteClass: (id: string) => void;
  onAddStudent: (student: Omit<Student, 'id'>) => void;
  onBulkAddStudents: (students: Omit<Student, 'id'>[]) => void;
  onUpdateStudent: (id: string, patch: Partial<Omit<Student, 'id'>>) => void;
  onDeleteStudent: (id: string) => void;
  onSelectStudent: (student: Student) => void;
}

const ACCENT_OPTIONS: AccentColor[] = ['indigo', 'emerald', 'sky', 'amber', 'rose'];

export const StudentsClassesView: React.FC<StudentsClassesViewProps> = ({
  classes,
  activeClass,
  students,
  assessments,
  attendance,
  marks,
  onSelectClass,
  onAddClass,
  onUpdateClass,
  onDeleteClass,
  onAddStudent,
  onBulkAddStudents,
  onUpdateStudent,
  onDeleteStudent,
  onSelectStudent,
}) => {
  const [search, setSearch] = useState('');
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [classModalOpen, setClassModalOpen] = useState(false);

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [stuName, setStuName] = useState('');
  const [stuRoll, setStuRoll] = useState('');
  const [stuEmail, setStuEmail] = useState('');
  const [stuPhone, setStuPhone] = useState('');

  const [bulkText, setBulkText] = useState('');

  const [editingClass, setEditingClass] = useState<ClassRoom | null>(null);
  const [clsCode, setClsCode] = useState('');
  const [clsName, setClsName] = useState('');
  const [clsSection, setClsSection] = useState('Section A');
  const [clsTeacher, setClsTeacher] = useState('');
  const [clsMinAtt, setClsMinAtt] = useState('75');
  const [clsAccent, setClsAccent] = useState<AccentColor>('indigo');

  const classStudents = students
    .filter((s) => s.classId === activeClass.id)
    .sort((a, b) => a.rollNo.localeCompare(b.rollNo));

  const classExams = assessments.filter((a) => a.classId === activeClass.id);

  const filteredStudents = classStudents.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.rollNo.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase())
  );

  // Student modal handlers
  const openAddStudent = () => {
    setEditingStudent(null);
    setStuName('');
    setStuRoll('');
    setStuEmail('');
    setStuPhone('');
    setStudentModalOpen(true);
  };

  const openEditStudent = (s: Student) => {
    setEditingStudent(s);
    setStuName(s.name);
    setStuRoll(s.rollNo);
    setStuEmail(s.email);
    setStuPhone(s.guardianPhone ?? '');
    setStudentModalOpen(true);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stuName.trim() || !stuRoll.trim()) return;
    const payload = {
      classId: activeClass.id,
      name: stuName.trim(),
      rollNo: stuRoll.trim(),
      email: stuEmail.trim() || `${stuRoll.trim().toLowerCase()}@edu.org`,
      guardianPhone: stuPhone.trim() || undefined,
    };
    if (editingStudent) {
      onUpdateStudent(editingStudent.id, payload);
    } else {
      onAddStudent(payload);
    }
    setStudentModalOpen(false);
  };

  const handleBulkImport = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const items: Omit<Student, 'id'>[] = [];
    lines.forEach((line, idx) => {
      const parts = line.split(',').map((p) => p.trim());
      if (parts.length >= 2) {
        items.push({
          classId: activeClass.id,
          rollNo: parts[0],
          name: parts[1],
          email: parts[2] || `${parts[0].toLowerCase()}@edu.org`,
        });
      } else {
        const autoRoll = `${activeClass.code}-${String(
          classStudents.length + idx + 1
        ).padStart(2, '0')}`;
        items.push({
          classId: activeClass.id,
          rollNo: autoRoll,
          name: parts[0],
          email: `${autoRoll.toLowerCase()}@edu.org`,
        });
      }
    });
    if (items.length > 0) {
      onBulkAddStudents(items);
    }
    setBulkText('');
    setBulkModalOpen(false);
  };

  // Class modal handlers
  const openAddClass = () => {
    setEditingClass(null);
    setClsCode('');
    setClsName('');
    setClsSection('Section A');
    setClsTeacher(activeClass.teacher);
    setClsMinAtt('75');
    setClsAccent('indigo');
    setClassModalOpen(true);
  };

  const openEditClass = (c: ClassRoom) => {
    setEditingClass(c);
    setClsCode(c.code);
    setClsName(c.name);
    setClsSection(c.section);
    setClsTeacher(c.teacher);
    setClsMinAtt(String(c.minAttendancePct));
    setClsAccent(c.accentColor);
    setClassModalOpen(true);
  };

  const handleSaveClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clsCode.trim() || !clsName.trim()) return;
    const payload = {
      code: clsCode.trim(),
      name: clsName.trim(),
      section: clsSection.trim() || 'Section A',
      teacher: clsTeacher.trim() || 'Class Teacher',
      minAttendancePct: Math.min(100, Math.max(0, Number(clsMinAtt) || 75)),
      accentColor: clsAccent,
    };
    if (editingClass) {
      onUpdateClass(editingClass.id, payload);
    } else {
      onAddClass(payload);
    }
    setClassModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Classes Directory */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Your Classes ({classes.length})
            </h3>
            <p className="text-xs text-slate-500">
              Switch active class or configure attendance thresholds
            </p>
          </div>
          <button
            onClick={openAddClass}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <BookPlus className="h-3.5 w-3.5" />
            Add Class
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {classes.map((cls) => {
            const count = students.filter((s) => s.classId === cls.id).length;
            const isSelected = cls.id === activeClass.id;
            return (
              <div
                key={cls.id}
                onClick={() => onSelectClass(cls.id)}
                className={`group cursor-pointer rounded-xl border p-4 transition ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-500'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="inline-block rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                      {cls.code} • {cls.section}
                    </span>
                    <h4 className="mt-2 text-sm font-bold text-slate-900">
                      {cls.name}
                    </h4>
                  </div>
                  <div
                    className="flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => openEditClass(cls)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      title="Edit class"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    {classes.length > 1 && (
                      <button
                        onClick={() => {
                          if (
                            window.confirm(
                              `Delete "${cls.code} — ${cls.name}" and all its students & records?`
                            )
                          ) {
                            onDeleteClass(cls.id);
                          }
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete class"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {count} students
                  </span>
                  <span>Target ≥ {cls.minAttendancePct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Students Roster for Active Class */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Student Roster — {activeClass.code} ({classStudents.length})
            </h3>
            <p className="text-xs text-slate-500">
              Click any student to open their full attendance & marks report card
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search roster..."
                className="w-44 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              onClick={() => setBulkModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Bulk Add
            </button>
            <button
              onClick={openAddStudent}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Add Student
            </button>
          </div>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="p-10 text-center">
            <GraduationCap className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-2 text-sm font-medium text-slate-600">
              {classStudents.length === 0
                ? 'No students enrolled in this class yet.'
                : 'No students match your search.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Roll No</th>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Attendance</th>
                  <th className="px-5 py-3">Avg. Marks</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((s) => {
                  const att = getStudentAttendanceSummary(
                    attendance,
                    activeClass.id,
                    s.id
                  );
                  const mrk = getStudentMarksSummary(classExams, marks, s.id);
                  const lowAtt =
                    att.percentage !== null &&
                    att.percentage < activeClass.minAttendancePct;

                  return (
                    <tr
                      key={s.id}
                      onClick={() => onSelectStudent(s)}
                      className="cursor-pointer transition hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-600">
                        {s.rollNo}
                      </td>
                      <td className="px-5 py-3">
                        <div className="font-semibold text-slate-900">{s.name}</div>
                        <div className="text-xs text-slate-400">{s.email}</div>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`font-semibold tabular-nums ${
                            att.percentage === null
                              ? 'text-slate-400'
                              : lowAtt
                              ? 'text-rose-600'
                              : 'text-emerald-600'
                          }`}
                        >
                          {att.percentage !== null ? `${att.percentage}%` : '—'}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold tabular-nums text-slate-800">
                            {mrk.percentage !== null ? `${mrk.percentage}%` : '—'}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${getGradeBadgeStyle(
                              mrk.letterGrade
                            )}`}
                          >
                            {mrk.letterGrade}
                          </span>
                        </div>
                      </td>
                      <td
                        className="px-5 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openEditStudent(s)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            title="Edit student"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Remove ${s.name} and their records from ${activeClass.code}?`
                                )
                              ) {
                                onDeleteStudent(s.id);
                              }
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Remove student"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Student Modal */}
      {studentModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
          onClick={() => setStudentModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingStudent ? 'Edit Student' : 'Add Student'}
              </h3>
              <button
                onClick={() => setStudentModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveStudent} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={stuName}
                  onChange={(e) => setStuName(e.target.value)}
                  placeholder="e.g. Aarav Patel"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Roll Number / ID
                </label>
                <input
                  type="text"
                  required
                  value={stuRoll}
                  onChange={(e) => setStuRoll(e.target.value)}
                  placeholder="e.g. 201-09"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Email (optional)
                </label>
                <input
                  type="email"
                  value={stuEmail}
                  onChange={(e) => setStuEmail(e.target.value)}
                  placeholder="student@edu.org"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Guardian Phone (optional)
                </label>
                <input
                  type="text"
                  value={stuPhone}
                  onChange={(e) => setStuPhone(e.target.value)}
                  placeholder="+91 98201 11200"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStudentModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Check className="h-3.5 w-3.5" />
                  {editingStudent ? 'Save Changes' : 'Add Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Import Students Modal */}
      {bulkModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
          onClick={() => setBulkModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Bulk Add Students to {activeClass.code}
              </h3>
              <button
                onClick={() => setBulkModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Paste one student per line as{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5">
                RollNo, Full Name, Email
              </code>{' '}
              or just student names.
            </p>
            <form onSubmit={handleBulkImport} className="mt-4 space-y-4">
              <textarea
                rows={6}
                required
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={`201-09, Kabir Sharma, kabir@edu.org\n201-10, Naina Joshi, naina@edu.org`}
                className="w-full rounded-xl border border-slate-200 p-3 font-mono text-xs focus:border-indigo-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBulkModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Import Students
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Class Modal */}
      {classModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
          onClick={() => setClassModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingClass ? 'Edit Class' : 'Create New Class'}
              </h3>
              <button
                onClick={() => setClassModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveClass} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Subject Code
                  </label>
                  <input
                    type="text"
                    required
                    value={clsCode}
                    onChange={(e) => setClsCode(e.target.value)}
                    placeholder="CS-201"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Section
                  </label>
                  <input
                    type="text"
                    value={clsSection}
                    onChange={(e) => setClsSection(e.target.value)}
                    placeholder="Section A"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Class / Course Title
                </label>
                <input
                  type="text"
                  required
                  value={clsName}
                  onChange={(e) => setClsName(e.target.value)}
                  placeholder="Data Structures & Algorithms"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Teacher Name
                  </label>
                  <input
                    type="text"
                    value={clsTeacher}
                    onChange={(e) => setClsTeacher(e.target.value)}
                    placeholder="Prof. Sharma"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Min Attendance %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={clsMinAtt}
                    onChange={(e) => setClsMinAtt(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Badge Accent
                </label>
                <div className="mt-1.5 flex gap-2">
                  {ACCENT_OPTIONS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setClsAccent(c)}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize ring-1 ${
                        clsAccent === c
                          ? 'bg-slate-900 text-white ring-slate-900'
                          : 'bg-slate-50 text-slate-600 ring-slate-200'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setClassModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  {editingClass ? 'Save Changes' : 'Create Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
