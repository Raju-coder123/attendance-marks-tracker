# ClassPulse — Attendance & Marks Tracker

A modern multi-role **Teacher & Student** Attendance and Marks Tracker built with **React**, **TypeScript**, **Vite**, and **Tailwind CSS**, using browser `localStorage` for zero-backend persistence.

## Features

- **Login & Sign Up Dashboard**:
  - Role-based sign in and registration for **Teacher / Admin** and **Student Portal**.
  - One-click demo logins, Remember Me session option, and password reset.
- **Teacher Portal**:
  - **Overview Dashboard**: KPIs for enrollment, average attendance, class average marks, at-risk student watchlist, attendance trend chart, and grade distribution.
  - **Attendance Register**: Daily register (`Present` / `Late` / `Absent` / `Excused`), bulk marking, cumulative percentages, full date history matrix, and CSV export.
  - **Marks & Gradebook**: Exams, Quizzes, Assignments, and Labs with inline scoring, pass/fail indicators, automatic letter grades (`A+` through `F`), teacher remarks, full gradebook matrix, and CSV export.
  - **Students & Classes**: Manage classes, thresholds, student rosters, bulk student import, and student report card drawers.
  - **Backup & Restore**: Download and restore full data backups as JSON files.
- **Student Portal**:
  - Personal dashboard showing attendance rate, target warning (with consecutive classes needed to recover), overall marks, letter grade, class standing/rank, complete attendance log, and downloadable report card CSV.

## Demo Credentials

- **Teacher**: `ananya.sharma@edu.org` / `teacher123`
- **Student**: `aarav.patel@edu.org` / `student123` (or `diya.nair@edu.org`, `kabir.mehta@edu.org`)

## Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
