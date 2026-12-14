import type { AttendanceStatus, TrackerState } from '../types';
import { makeAttendanceKey, shiftDateISO, getTodayISO } from '../utils/analytics';

export function createSeedData(): TrackerState {
  const today = getTodayISO();
  const d1 = shiftDateISO(today, -6);
  const d2 = shiftDateISO(today, -5);
  const d3 = shiftDateISO(today, -4);
  const d4 = shiftDateISO(today, -3);
  const d5 = shiftDateISO(today, -2);
  const d6 = shiftDateISO(today, -1);

  const classes = [
    {
      id: 'cls-cs201',
      code: 'CS-201',
      name: 'Data Structures & Algorithms',
      section: 'Section A',
      teacher: 'Prof. Ananya Sharma',
      minAttendancePct: 75,
      accentColor: 'indigo' as const,
    },
    {
      id: 'cls-cs304',
      code: 'CS-304',
      name: 'Web Engineering Studio',
      section: 'Section B',
      teacher: 'Prof. Ananya Sharma',
      minAttendancePct: 75,
      accentColor: 'emerald' as const,
    },
  ];

  const students = [
    { id: 'stu-1', classId: 'cls-cs201', rollNo: '201-01', name: 'Aarav Patel', email: 'aarav.patel@edu.org', guardianPhone: '+91 98201 11201' },
    { id: 'stu-2', classId: 'cls-cs201', rollNo: '201-02', name: 'Diya Nair', email: 'diya.nair@edu.org', guardianPhone: '+91 98201 11202' },
    { id: 'stu-3', classId: 'cls-cs201', rollNo: '201-03', name: 'Kabir Mehta', email: 'kabir.mehta@edu.org', guardianPhone: '+91 98201 11203' },
    { id: 'stu-4', classId: 'cls-cs201', rollNo: '201-04', name: 'Meera Krishnan', email: 'meera.k@edu.org', guardianPhone: '+91 98201 11204' },
    { id: 'stu-5', classId: 'cls-cs201', rollNo: '201-05', name: 'Rohan Verma', email: 'rohan.verma@edu.org', guardianPhone: '+91 98201 11205' },
    { id: 'stu-6', classId: 'cls-cs201', rollNo: '201-06', name: 'Sana Siddiqui', email: 'sana.s@edu.org', guardianPhone: '+91 98201 11206' },
    { id: 'stu-7', classId: 'cls-cs201', rollNo: '201-07', name: 'Vivaan Joshi', email: 'vivaan.j@edu.org', guardianPhone: '+91 98201 11207' },
    { id: 'stu-8', classId: 'cls-cs201', rollNo: '201-08', name: 'Zoya Khan', email: 'zoya.khan@edu.org', guardianPhone: '+91 98201 11208' },

    { id: 'stu-9', classId: 'cls-cs304', rollNo: '304-01', name: 'Aditya Rao', email: 'aditya.rao@edu.org' },
    { id: 'stu-10', classId: 'cls-cs304', rollNo: '304-02', name: 'Ishita Sen', email: 'ishita.sen@edu.org' },
    { id: 'stu-11', classId: 'cls-cs304', rollNo: '304-03', name: 'Nikhil Gupta', email: 'nikhil.g@edu.org' },
    { id: 'stu-12', classId: 'cls-cs304', rollNo: '304-04', name: 'Priya Das', email: 'priya.das@edu.org' },
    { id: 'stu-13', classId: 'cls-cs304', rollNo: '304-05', name: 'Tanvi Kulkarni', email: 'tanvi.k@edu.org' },
  ];

  const assessments = [
    {
      id: 'ex-1',
      classId: 'cls-cs201',
      title: 'Quiz 1: Complexity & Arrays',
      category: 'Quiz' as const,
      date: d2,
      maxMarks: 20,
      passMarks: 8,
    },
    {
      id: 'ex-2',
      classId: 'cls-cs201',
      title: 'Lab 1: Linked Lists & Stacks',
      category: 'Lab' as const,
      date: d4,
      maxMarks: 30,
      passMarks: 12,
    },
    {
      id: 'ex-3',
      classId: 'cls-cs201',
      title: 'Midterm Examination',
      category: 'Exam' as const,
      date: d6,
      maxMarks: 100,
      passMarks: 40,
    },
    {
      id: 'ex-4',
      classId: 'cls-cs304',
      title: 'Assignment 1: Responsive Grid',
      category: 'Assignment' as const,
      date: d3,
      maxMarks: 25,
      passMarks: 10,
    },
    {
      id: 'ex-5',
      classId: 'cls-cs304',
      title: 'Midterm Practical',
      category: 'Exam' as const,
      date: d6,
      maxMarks: 50,
      passMarks: 20,
    },
  ];

  const cs201Dates = [d1, d2, d3, d4, d5, d6];
  const cs201Patterns: Record<string, AttendanceStatus[]> = {
    'stu-1': ['present', 'present', 'present', 'late', 'present', 'present'],
    'stu-2': ['present', 'present', 'present', 'present', 'present', 'present'],
    'stu-3': ['absent', 'present', 'absent', 'absent', 'present', 'absent'], // at risk attendance (33%)
    'stu-4': ['present', 'present', 'excused', 'present', 'present', 'present'],
    'stu-5': ['present', 'absent', 'present', 'absent', 'late', 'absent'], // at risk (50%)
    'stu-6': ['present', 'present', 'present', 'present', 'late', 'present'],
    'stu-7': ['late', 'present', 'present', 'present', 'present', 'present'],
    'stu-8': ['present', 'present', 'absent', 'present', 'present', 'present'],
  };

  const attendance: TrackerState['attendance'] = {};
  cs201Dates.forEach((dt, idx) => {
    const rec: Record<string, AttendanceStatus> = {};
    for (const [stuId, arr] of Object.entries(cs201Patterns)) {
      rec[stuId] = arr[idx];
    }
    attendance[makeAttendanceKey('cls-cs201', dt)] = rec;
  });

  const cs304Dates = [d2, d4, d5, d6];
  const cs304Patterns: Record<string, AttendanceStatus[]> = {
    'stu-9': ['present', 'present', 'present', 'present'],
    'stu-10': ['present', 'late', 'present', 'present'],
    'stu-11': ['absent', 'absent', 'present', 'absent'],
    'stu-12': ['present', 'present', 'excused', 'present'],
    'stu-13': ['present', 'present', 'present', 'late'],
  };
  cs304Dates.forEach((dt, idx) => {
    const rec: Record<string, AttendanceStatus> = {};
    for (const [stuId, arr] of Object.entries(cs304Patterns)) {
      rec[stuId] = arr[idx];
    }
    attendance[makeAttendanceKey('cls-cs304', dt)] = rec;
  });

  const marks: TrackerState['marks'] = {
    'ex-1': {
      'stu-1': { score: 17 },
      'stu-2': { score: 19 },
      'stu-3': { score: 9 },
      'stu-4': { score: 18 },
      'stu-5': { score: 7, remarks: 'Needs revision on Big-O' },
      'stu-6': { score: 16 },
      'stu-7': { score: 15 },
      'stu-8': { score: 18 },
    },
    'ex-2': {
      'stu-1': { score: 26 },
      'stu-2': { score: 29 },
      'stu-3': { score: 14 },
      'stu-4': { score: 27 },
      'stu-5': { score: 11 },
      'stu-6': { score: 25 },
      'stu-7': { score: 22 },
      'stu-8': { score: 28 },
    },
    'ex-3': {
      'stu-1': { score: 84 },
      'stu-2': { score: 94, remarks: 'Top scorer' },
      'stu-3': { score: 42 },
      'stu-4': { score: 88 },
      'stu-5': { score: 34, remarks: 'Below pass mark' },
      'stu-6': { score: 79 },
      'stu-7': { score: 71 },
      'stu-8': { score: 86 },
    },
    'ex-4': {
      'stu-9': { score: 22 },
      'stu-10': { score: 24 },
      'stu-11': { score: 13 },
      'stu-12': { score: 21 },
      'stu-13': { score: 23 },
    },
    'ex-5': {
      'stu-9': { score: 44 },
      'stu-10': { score: 47 },
      'stu-11': { score: 18, remarks: 'Incomplete submission' },
      'stu-12': { score: 41 },
      'stu-13': { score: 45 },
    },
  };

  return {
    classes,
    students,
    assessments,
    attendance,
    marks,
    activeClassId: classes[0].id,
  };
}
