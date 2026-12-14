import React, { useState } from 'react';
import {
  GraduationCap,
  BookOpen,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Hash,
  Building2,
  AlertCircle,
  KeyRound,
} from 'lucide-react';
import type { AuthUser, ClassRoom, UserRole } from '../types';

interface AuthViewProps {
  classes: ClassRoom[];
  studentCount: number;
  onLogin: (
    email: string,
    password: string,
    role: UserRole,
    remember: boolean
  ) => { ok: true; user: AuthUser } | { ok: false; error: string };
  onDemoLogin: (userId: string) => void;
  onRegister: (input: {
    role: UserRole;
    name: string;
    email: string;
    password: string;
    rollNo?: string;
    department?: string;
    classId?: string;
  }) => { ok: true; user: AuthUser } | { ok: false; error: string };
  onResetPassword: (
    email: string,
    newPassword: string
  ) => { ok: true } | { ok: false; error: string };
}

export const AuthView: React.FC<AuthViewProps> = ({
  classes,
  studentCount,
  onLogin,
  onDemoLogin,
  onRegister,
  onResetPassword,
}) => {
  const [role, setRole] = useState<UserRole>('teacher');
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [department, setDepartment] = useState('');
  const [classId, setClassId] = useState(classes[0]?.id ?? '');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const switchMode = (next: 'signin' | 'signup' | 'forgot') => {
    setMode(next);
    setError(null);
    setInfo(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (mode === 'signin') {
      const res = onLogin(email, password, role, rememberMe);
      if (!res.ok) setError(res.error);
      return;
    }

    if (mode === 'signup') {
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (role === 'student' && !rollNo.trim()) {
        setError('Please enter your Roll Number.');
        return;
      }
      const res = onRegister({
        role,
        name,
        email,
        password,
        rollNo: role === 'student' ? rollNo : undefined,
        department: role === 'teacher' ? department : undefined,
        classId: role === 'student' ? classId || classes[0]?.id : undefined,
      });
      if (!res.ok) setError(res.error);
      return;
    }

    if (mode === 'forgot') {
      if (password.length < 6) {
        setError('New password must be at least 6 characters.');
        return;
      }
      const res = onResetPassword(email, password);
      if (!res.ok) {
        setError(res.error);
      } else {
        setInfo('Password updated! You can now sign in with your new password.');
        setMode('signin');
        setPassword('');
      }
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Left Showcase Panel */}
      <div className="relative hidden w-5/12 flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 p-10 text-white lg:flex">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-sky-500/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm ring-1 ring-white/25">
            <GraduationCap className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="font-display text-xl font-extrabold tracking-tight">
              ClassPulse
            </div>
            <div className="text-xs font-medium text-indigo-200">
              Attendance & Marks Tracker
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-100 ring-1 ring-white/15">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Teacher & Student Portals
            </span>
            <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight">
              One workspace for daily attendance, gradebooks, and student insights.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-indigo-100/90">
              Teachers mark attendance and enter exam scores in seconds. Students sign in to track their attendance percentage, report cards, and class standing.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-xs">
              <div className="text-2xl font-bold">{classes.length}</div>
              <div className="mt-0.5 text-xs text-indigo-200">Active Classes</div>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-xs">
              <div className="text-2xl font-bold">{studentCount}</div>
              <div className="mt-0.5 text-xs text-indigo-200">Enrolled Students</div>
            </div>
          </div>

          <div className="space-y-2.5 text-xs text-indigo-100">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              Instant sync between Teacher Gradebook & Student Portal
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              Automatic at-risk attendance alerts & letter grading
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              100% browser-local storage with CSV & JSON export
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-indigo-200/80">
          Demo credentials are pre-loaded for instant testing.
        </div>
      </div>

      {/* Right Auth Panel */}
      <div className="flex flex-1 flex-col items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md">
          {/* Mobile Brand */}
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-lg font-extrabold text-slate-900">
                ClassPulse
              </div>
              <div className="text-xs text-slate-500">Attendance & Marks Tracker</div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            {/* Role Selector */}
            {mode !== 'forgot' && (
              <div className="mb-5">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Select Portal Role
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setRole('teacher');
                      setError(null);
                    }}
                    className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                      role === 'teacher'
                        ? 'bg-white text-indigo-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <BookOpen className="h-4 w-4" />
                    Teacher / Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRole('student');
                      setError(null);
                    }}
                    className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                      role === 'student'
                        ? 'bg-white text-indigo-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <GraduationCap className="h-4 w-4" />
                    Student Portal
                  </button>
                </div>
              </div>
            )}

            {/* Heading */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {mode === 'signin'
                    ? 'Sign in to your account'
                    : mode === 'signup'
                    ? `Create ${role === 'teacher' ? 'Teacher' : 'Student'} account`
                    : 'Reset your password'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {mode === 'signin'
                    ? role === 'teacher'
                      ? 'Manage classes, attendance registers, and exam grades.'
                      : 'View your attendance rate, exam scores, and report card.'
                    : mode === 'signup'
                    ? 'Saved locally in your browser for instant access.'
                    : 'Enter your registered email and choose a new password.'}
                </p>
              </div>
            </div>

            {/* Alerts */}
            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {info && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{info}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Full Name
                  </label>
                  <div className="relative mt-1">
                    <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={
                        role === 'teacher' ? 'Prof. Priya Nair' : 'Riya Verma'
                      }
                      className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Email Address
                </label>
                <div className="relative mt-1">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      role === 'teacher'
                        ? 'ananya.sharma@edu.org'
                        : 'aarav.patel@edu.org'
                    }
                    className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {mode === 'signup' && role === 'student' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Roll Number
                    </label>
                    <div className="relative mt-1">
                      <Hash className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={rollNo}
                        onChange={(e) => setRollNo(e.target.value)}
                        placeholder="201-09"
                        className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Class
                    </label>
                    <select
                      value={classId}
                      onChange={(e) => setClassId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    >
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {mode === 'signup' && role === 'teacher' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Department (optional)
                  </label>
                  <div className="relative mt-1">
                    <Building2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="Computer Science"
                      className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {mode === 'forgot' ? 'New Password' : 'Password'}
                </label>
                <div className="relative mt-1">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 py-2 pr-9 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Confirm Password
                  </label>
                  <div className="relative mt-1">
                    <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {mode === 'signin' && (
                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                {mode === 'signin'
                  ? `Sign In as ${role === 'teacher' ? 'Teacher' : 'Student'}`
                  : mode === 'signup'
                  ? 'Create Account'
                  : 'Update Password'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Quick Demo Login */}
            {mode === 'signin' && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>Quick Demo Login</span>
                  <span className="font-normal normal-case text-slate-400">
                    1-click access
                  </span>
                </div>

                {role === 'teacher' ? (
                  <button
                    type="button"
                    onClick={() => onDemoLogin('usr-teacher-1')}
                    className="mt-2.5 flex w-full items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-left text-xs transition hover:bg-indigo-50"
                  >
                    <div>
                      <div className="font-bold text-indigo-900">
                        Prof. Ananya Sharma
                      </div>
                      <div className="text-[11px] text-indigo-600">
                        ananya.sharma@edu.org • pass: teacher123
                      </div>
                    </div>
                    <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                      Enter
                    </span>
                  </button>
                ) : (
                  <div className="mt-2.5 space-y-2">
                    <button
                      type="button"
                      onClick={() => onDemoLogin('usr-student-1')}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs transition hover:border-indigo-200 hover:bg-indigo-50/40"
                    >
                      <div>
                        <span className="font-bold text-slate-800">Aarav Patel</span>
                        <span className="ml-1.5 text-[11px] text-slate-500">
                          (#201-01)
                        </span>
                        <div className="text-[11px] text-slate-400">
                          aarav.patel@edu.org • pass: student123
                        </div>
                      </div>
                      <span className="rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-indigo-600 ring-1 ring-slate-200">
                        Login
                      </span>
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onDemoLogin('usr-student-2')}
                        className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-left text-[11px] transition hover:bg-emerald-50"
                      >
                        <div className="font-bold text-emerald-900">Diya Nair</div>
                        <div className="text-emerald-700">Top Performer (#201-02)</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDemoLogin('usr-student-3')}
                        className="rounded-xl border border-rose-200 bg-rose-50/60 px-3 py-2 text-left text-[11px] transition hover:bg-rose-50"
                      >
                        <div className="font-bold text-rose-900">Kabir Mehta</div>
                        <div className="text-rose-700">At-Risk Alert (#201-03)</div>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Mode Switch Footer */}
            <div className="mt-5 text-center text-xs text-slate-500">
              {mode === 'signin' ? (
                <>
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Create account
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Back to Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
