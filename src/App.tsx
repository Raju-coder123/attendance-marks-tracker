import React, { useRef, useState } from 'react';
import {
  LayoutDashboard,
  ClipboardCheck,
  Award,
  Users,
  GraduationCap,
  Download,
  Upload,
  RotateCcw,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import type { ActiveTab, Student, TrackerState, UserRole } from './types';
import { useTrackerStore } from './store/useTrackerStore';
import { useAuthStore } from './store/useAuthStore';
import { AuthView } from './components/AuthView';
import { StudentPortalView } from './components/StudentPortalView';
import { DashboardView } from './components/DashboardView';
import { AttendanceView } from './components/AttendanceView';
import { MarksView } from './components/MarksView';
import { StudentsClassesView } from './components/StudentsClassesView';
import { StudentReportModal } from './components/StudentReportModal';

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'attendance', label: 'Attendance', icon: ClipboardCheck },
  { id: 'marks', label: 'Marks & Grades', icon: Award },
  { id: 'students', label: 'Students & Classes', icon: Users },
];

export function App() {
  const {
    state,
    setActiveClassId,
    addClass,
    updateClass,
    deleteClass,
    addStudent,
    bulkAddStudents,
    updateStudent,
    deleteStudent,
    setStudentAttendance,
    setBulkAttendance,
    addAssessment,
    updateAssessment,
    deleteAssessment,
    setStudentMark,
    resetToDemoData,
    importState,
  } = useTrackerStore();

  const {
    currentUser,
    login,
    loginDemo,
    register,
    resetPassword,
    logout,
  } = useAuthStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeClass =
    state.classes.find((c) => c.id === state.activeClassId) ?? state.classes[0];

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const handleRegister = (input: {
    role: UserRole;
    name: string;
    email: string;
    password: string;
    rollNo?: string;
    department?: string;
    classId?: string;
  }) => {
    const res = register(input);
    if (res.ok && input.role === 'student') {
      const existsInRoster = state.students.some(
        (s) =>
          s.email.toLowerCase() === input.email.trim().toLowerCase() ||
          (input.rollNo &&
            s.rollNo.toLowerCase() === input.rollNo.trim().toLowerCase())
      );
      if (!existsInRoster && (input.classId || state.classes[0]?.id)) {
        addStudent({
          classId: input.classId || state.classes[0].id,
          name: input.name.trim(),
          rollNo: input.rollNo?.trim() || 'NEW-01',
          email: input.email.trim().toLowerCase(),
        });
      }
    }
    return res;
  };

  // Show Login / Sign Up Dashboard when not signed in
  if (!currentUser) {
    return (
      <AuthView
        classes={state.classes}
        studentCount={state.students.length}
        onLogin={login}
        onDemoLogin={loginDemo}
        onRegister={handleRegister}
        onResetPassword={resetPassword}
      />
    );
  }

  // Show Student Portal when signed in as a student
  if (currentUser.role === 'student') {
    return (
      <StudentPortalView
        user={currentUser}
        classes={state.classes}
        students={state.students}
        assessments={state.assessments}
        attendance={state.attendance}
        marks={state.marks}
        onLogout={logout}
      />
    );
  }

  const handleBackupJSON = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `classpulse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON downloaded');
  };

  const handleRestoreJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as TrackerState;
        importState(parsed);
        showToast('Backup restored successfully');
      } catch {
        showToast('Invalid JSON backup file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-base font-extrabold tracking-tight text-slate-900">
              ClassPulse
            </div>
            <div className="text-[11px] font-medium text-slate-400">
              Teacher Portal
            </div>
          </div>
        </div>

        {/* Active Class Switcher */}
        <div className="border-b border-slate-100 p-4">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Active Class
          </label>
          <select
            value={activeClass?.id ?? ''}
            onChange={(e) => setActiveClassId(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
          >
            {state.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? 'text-indigo-600' : 'text-slate-400'
                  }`}
                />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Data Controls */}
        <div className="border-t border-slate-100 p-4 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Browser Storage
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleBackupJSON}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              title="Download JSON backup"
            >
              <Download className="h-3.5 w-3.5" />
              Backup
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              title="Restore from JSON backup"
            >
              <Upload className="h-3.5 w-3.5" />
              Restore
            </button>
          </div>
          <button
            onClick={() => {
              if (
                window.confirm(
                  'Reset all classes, attendance, and marks back to demo sample data?'
                )
              ) {
                resetToDemoData();
                showToast('Demo data restored');
              }
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-slate-50 hover:text-slate-600"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleRestoreJSON}
            className="hidden"
          />
        </div>

        {/* Signed-in Teacher Profile + Sign Out */}
        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-slate-900">
                {currentUser.name}
              </div>
              <div className="truncate text-[11px] text-slate-400">
                {currentUser.email}
              </div>
            </div>
            <button
              onClick={logout}
              className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="flex h-full w-64 flex-col bg-white p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <GraduationCap className="h-5 w-5 text-indigo-600" />
                ClassPulse
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1 text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4">
              <select
                value={activeClass?.id ?? ''}
                onChange={(e) => setActiveClassId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800"
              >
                {state.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <nav className="mt-4 flex-1 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      active
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-100 pt-3">
              <div className="mb-2 text-xs font-semibold text-slate-800">
                {currentUser.name}
              </div>
              <button
                onClick={logout}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3.5 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </h1>
              {activeClass && (
                <p className="text-xs text-slate-500">
                  {activeClass.code} • {activeClass.name} ({activeClass.section})
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 sm:inline-flex">
              Auto-saved locally
            </span>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {activeClass && activeTab === 'dashboard' && (
            <DashboardView
              classroom={activeClass}
              students={state.students}
              assessments={state.assessments}
              attendance={state.attendance}
              marks={state.marks}
              onNavigate={setActiveTab}
              onSelectStudent={setSelectedStudent}
            />
          )}

          {activeClass && activeTab === 'attendance' && (
            <AttendanceView
              classroom={activeClass}
              students={state.students}
              attendance={state.attendance}
              onSetStatus={setStudentAttendance}
              onBulkSet={setBulkAttendance}
              onSelectStudent={setSelectedStudent}
            />
          )}

          {activeClass && activeTab === 'marks' && (
            <MarksView
              classroom={activeClass}
              students={state.students}
              assessments={state.assessments}
              marks={state.marks}
              onAddAssessment={addAssessment}
              onUpdateAssessment={updateAssessment}
              onDeleteAssessment={deleteAssessment}
              onSetMark={setStudentMark}
              onSelectStudent={setSelectedStudent}
            />
          )}

          {activeClass && activeTab === 'students' && (
            <StudentsClassesView
              classes={state.classes}
              activeClass={activeClass}
              students={state.students}
              assessments={state.assessments}
              attendance={state.attendance}
              marks={state.marks}
              onSelectClass={setActiveClassId}
              onAddClass={addClass}
              onUpdateClass={updateClass}
              onDeleteClass={deleteClass}
              onAddStudent={addStudent}
              onBulkAddStudents={bulkAddStudents}
              onUpdateStudent={updateStudent}
              onDeleteStudent={deleteStudent}
              onSelectStudent={setSelectedStudent}
            />
          )}
        </main>
      </div>

      {/* Student Report Card Drawer */}
      <StudentReportModal
        student={selectedStudent}
        classroom={
          selectedStudent
            ? state.classes.find((c) => c.id === selectedStudent.classId)
            : undefined
        }
        assessments={state.assessments}
        attendance={state.attendance}
        marks={state.marks}
        onClose={() => setSelectedStudent(null)}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
