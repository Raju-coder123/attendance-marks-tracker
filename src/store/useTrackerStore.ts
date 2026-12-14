import { useEffect, useState, useCallback } from 'react';
import type {
  Assessment,
  AttendanceStatus,
  ClassRoom,
  Student,
  TrackerState,
} from '../types';
import { createSeedData } from '../data/seedData';
import { makeAttendanceKey } from '../utils/analytics';

const STORAGE_KEY = 'classpulse_tracker_v1';

function loadInitialState(): TrackerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TrackerState;
      if (parsed && Array.isArray(parsed.classes) && parsed.classes.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed data if storage is corrupted
  }
  return createSeedData();
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function useTrackerStore() {
  const [state, setState] = useState<TrackerState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const setActiveClassId = useCallback((classId: string) => {
    setState((prev) => ({ ...prev, activeClassId: classId }));
  }, []);

  // Class CRUD
  const addClass = useCallback((cls: Omit<ClassRoom, 'id'>) => {
    const newClass: ClassRoom = { ...cls, id: uid('cls') };
    setState((prev) => ({
      ...prev,
      classes: [...prev.classes, newClass],
      activeClassId: newClass.id,
    }));
    return newClass.id;
  }, []);

  const updateClass = useCallback((id: string, patch: Partial<Omit<ClassRoom, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteClass = useCallback((id: string) => {
    setState((prev) => {
      const remaining = prev.classes.filter((c) => c.id !== id);
      const removedStudentIds = new Set(
        prev.students.filter((s) => s.classId === id).map((s) => s.id)
      );
      const removedAssessmentIds = new Set(
        prev.assessments.filter((a) => a.classId === id).map((a) => a.id)
      );

      const nextAttendance = { ...prev.attendance };
      for (const k of Object.keys(nextAttendance)) {
        if (k.startsWith(`${id}__`)) delete nextAttendance[k];
      }

      const nextMarks = { ...prev.marks };
      for (const k of removedAssessmentIds) {
        delete nextMarks[k];
      }

      return {
        ...prev,
        classes: remaining,
        students: prev.students.filter((s) => !removedStudentIds.has(s.id)),
        assessments: prev.assessments.filter((a) => a.classId !== id),
        attendance: nextAttendance,
        marks: nextMarks,
        activeClassId:
          prev.activeClassId === id ? remaining[0]?.id ?? '' : prev.activeClassId,
      };
    });
  }, []);

  // Student CRUD
  const addStudent = useCallback((student: Omit<Student, 'id'>) => {
    const newStudent: Student = { ...student, id: uid('stu') };
    setState((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
    }));
  }, []);

  const bulkAddStudents = useCallback((items: Omit<Student, 'id'>[]) => {
    const created = items.map((item) => ({ ...item, id: uid('stu') }));
    setState((prev) => ({
      ...prev,
      students: [...prev.students, ...created],
    }));
  }, []);

  const updateStudent = useCallback((id: string, patch: Partial<Omit<Student, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }, []);

  const deleteStudent = useCallback((id: string) => {
    setState((prev) => {
      const nextAttendance = { ...prev.attendance };
      for (const key of Object.keys(nextAttendance)) {
        if (nextAttendance[key]?.[id]) {
          const copy = { ...nextAttendance[key] };
          delete copy[id];
          nextAttendance[key] = copy;
        }
      }
      const nextMarks = { ...prev.marks };
      for (const exId of Object.keys(nextMarks)) {
        if (nextMarks[exId]?.[id]) {
          const copy = { ...nextMarks[exId] };
          delete copy[id];
          nextMarks[exId] = copy;
        }
      }
      return {
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
        attendance: nextAttendance,
        marks: nextMarks,
      };
    });
  }, []);

  // Attendance operations
  const setStudentAttendance = useCallback(
    (classId: string, date: string, studentId: string, status: AttendanceStatus | null) => {
      const key = makeAttendanceKey(classId, date);
      setState((prev) => {
        const dayMap = { ...(prev.attendance[key] ?? {}) };
        if (status === null) {
          delete dayMap[studentId];
        } else {
          dayMap[studentId] = status;
        }
        return {
          ...prev,
          attendance: {
            ...prev.attendance,
            [key]: dayMap,
          },
        };
      });
    },
    []
  );

  const setBulkAttendance = useCallback(
    (classId: string, date: string, studentIds: string[], status: AttendanceStatus | null) => {
      const key = makeAttendanceKey(classId, date);
      setState((prev) => {
        if (status === null) {
          const next = { ...prev.attendance };
          delete next[key];
          return { ...prev, attendance: next };
        }
        const dayMap: Record<string, AttendanceStatus> = { ...(prev.attendance[key] ?? {}) };
        for (const sid of studentIds) {
          dayMap[sid] = status;
        }
        return {
          ...prev,
          attendance: {
            ...prev.attendance,
            [key]: dayMap,
          },
        };
      });
    },
    []
  );

  // Assessment & Marks CRUD
  const addAssessment = useCallback((assessment: Omit<Assessment, 'id'>) => {
    const newAssessment: Assessment = { ...assessment, id: uid('ex') };
    setState((prev) => ({
      ...prev,
      assessments: [...prev.assessments, newAssessment],
    }));
    return newAssessment.id;
  }, []);

  const updateAssessment = useCallback(
    (id: string, patch: Partial<Omit<Assessment, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        assessments: prev.assessments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      }));
    },
    []
  );

  const deleteAssessment = useCallback((id: string) => {
    setState((prev) => {
      const nextMarks = { ...prev.marks };
      delete nextMarks[id];
      return {
        ...prev,
        assessments: prev.assessments.filter((a) => a.id !== id),
        marks: nextMarks,
      };
    });
  }, []);

  const setStudentMark = useCallback(
    (assessmentId: string, studentId: string, score: number | null, remarks?: string) => {
      setState((prev) => {
        const examMarks = { ...(prev.marks[assessmentId] ?? {}) };
        examMarks[studentId] = {
          score,
          remarks: remarks !== undefined ? remarks : examMarks[studentId]?.remarks,
        };
        return {
          ...prev,
          marks: {
            ...prev.marks,
            [assessmentId]: examMarks,
          },
        };
      });
    },
    []
  );

  // Backup / Reset
  const resetToDemoData = useCallback(() => {
    const fresh = createSeedData();
    setState(fresh);
  }, []);

  const importState = useCallback((imported: TrackerState) => {
    if (!imported || !Array.isArray(imported.classes)) {
      throw new Error('Invalid backup file format.');
    }
    setState(imported);
  }, []);

  return {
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
  };
}
