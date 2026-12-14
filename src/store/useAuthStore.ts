import { useCallback, useEffect, useState } from 'react';
import type { AuthSession, AuthUser, UserRole } from '../types';

const USERS_KEY = 'classpulse_auth_users_v1';
const SESSION_KEY = 'classpulse_auth_session_v1';

export const DEMO_USERS: AuthUser[] = [
  {
    id: 'usr-teacher-1',
    role: 'teacher',
    name: 'Prof. Ananya Sharma',
    email: 'ananya.sharma@edu.org',
    password: 'teacher123',
    department: 'Computer Science',
  },
  {
    id: 'usr-student-1',
    role: 'student',
    name: 'Aarav Patel',
    email: 'aarav.patel@edu.org',
    password: 'student123',
    rollNo: '201-01',
  },
  {
    id: 'usr-student-2',
    role: 'student',
    name: 'Diya Nair',
    email: 'diya.nair@edu.org',
    password: 'student123',
    rollNo: '201-02',
  },
  {
    id: 'usr-student-3',
    role: 'student',
    name: 'Kabir Mehta',
    email: 'kabir.mehta@edu.org',
    password: 'student123',
    rollNo: '201-03',
  },
];

function loadUsers(): AuthUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AuthUser[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback to demo users
  }
  return DEMO_USERS;
}

function loadSession(): AuthSession | null {
  try {
    const raw =
      localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AuthSession;
      if (parsed && parsed.userId) return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

export function useAuthStore() {
  const [users, setUsers] = useState<AuthUser[]>(loadUsers);
  const [session, setSession] = useState<AuthSession | null>(loadSession);

  useEffect(() => {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch {
      // ignore
    }
  }, [users]);

  const currentUser =
    session ? users.find((u) => u.id === session.userId) ?? null : null;

  const persistSession = (next: AuthSession | null, remember: boolean) => {
    setSession(next);
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      if (next) {
        const target = remember ? localStorage : sessionStorage;
        target.setItem(SESSION_KEY, JSON.stringify(next));
      }
    } catch {
      // ignore
    }
  };

  const login = useCallback(
    (
      email: string,
      password: string,
      role: UserRole,
      remember = true
    ): { ok: true; user: AuthUser } | { ok: false; error: string } => {
      const normalized = email.trim().toLowerCase();
      const found = users.find(
        (u) => u.email.toLowerCase() === normalized && u.role === role
      );
      if (!found) {
        const otherRole = users.find((u) => u.email.toLowerCase() === normalized);
        if (otherRole) {
          return {
            ok: false,
            error: `This account is registered as a ${otherRole.role}. Please switch to the ${otherRole.role} tab.`,
          };
        }
        return { ok: false, error: 'No account found with this email.' };
      }
      if (found.password !== password) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }
      persistSession({ userId: found.id }, remember);
      return { ok: true, user: found };
    },
    [users]
  );

  const loginDemo = useCallback(
    (userId: string) => {
      const found = users.find((u) => u.id === userId);
      if (found) {
        persistSession({ userId: found.id }, true);
      }
    },
    [users]
  );

  const register = useCallback(
    (input: {
      role: UserRole;
      name: string;
      email: string;
      password: string;
      rollNo?: string;
      department?: string;
    }): { ok: true; user: AuthUser } | { ok: false; error: string } => {
      const normalized = input.email.trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === normalized)) {
        return {
          ok: false,
          error: 'An account with this email already exists.',
        };
      }
      const newUser: AuthUser = {
        id: `usr-${Date.now().toString(36)}`,
        role: input.role,
        name: input.name.trim(),
        email: normalized,
        password: input.password,
        rollNo: input.rollNo?.trim() || undefined,
        department: input.department?.trim() || undefined,
      };
      setUsers((prev) => [...prev, newUser]);
      persistSession({ userId: newUser.id }, true);
      return { ok: true, user: newUser };
    },
    [users]
  );

  const resetPassword = useCallback(
    (
      email: string,
      newPassword: string
    ): { ok: true } | { ok: false; error: string } => {
      const normalized = email.trim().toLowerCase();
      const exists = users.some((u) => u.email.toLowerCase() === normalized);
      if (!exists) {
        return { ok: false, error: 'No account found with that email.' };
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.email.toLowerCase() === normalized ? { ...u, password: newPassword } : u
        )
      );
      return { ok: true };
    },
    [users]
  );

  const logout = useCallback(() => {
    persistSession(null, true);
  }, []);

  return {
    users,
    currentUser,
    login,
    loginDemo,
    register,
    resetPassword,
    logout,
  };
}
