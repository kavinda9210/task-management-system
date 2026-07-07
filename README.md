<div align="center">

<br/>

<img src="https://img.shields.io/badge/TaskBoard-v1.0.0-6366f1?style=for-the-badge&logo=checkmarx&logoColor=white" alt="TaskBoard" />

<h1>⚡ TaskBoard</h1>

<p><strong>A secure, full-featured task management system with role-based access control, Kanban boards, calendar views, private tasks, and a live security audit trail — all powered by Supabase.</strong></p>

<br/>

[![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=white&labelColor=20232a)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ecf8e?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/license-MIT-f59e0b?style=flat-square)](LICENSE)

<br/>

</div>

---

## 📸 Overview

TaskBoard is a production-ready, single-page task management application built on **React 19 + TypeScript + Vite** with **Supabase** as the real-time PostgreSQL backend. It features a complete custom authentication system, granular role-based permissions, multiple task views, and a tamper-evident security audit log — all wrapped in a polished dark/light mode UI.

---

## ✨ Features

### 🗂️ Task Management
| Feature | Description |
|---|---|
| **Kanban Board** | Drag-and-drop tasks across `Todo → In Progress → Review → Done` columns |
| **Calendar View** | Monthly calendar with task overlays, due-date tracking, and click-to-create |
| **Private Tasks** | Personal tasks visible only to the creator |
| **Task Priority** | `Low`, `Medium`, and `High` priority levels with visual indicators |
| **Task Assignment** | Assign tasks to any team member with inline user picker |

### 🔐 Security & Access Control
| Feature | Description |
|---|---|
| **Custom Auth** | Login / Registration with SHA-256 password hashing (no Supabase Auth required) |
| **Role-Based Access** | `Admin` and `Member` roles with enforced, per-action permission checks |
| **User Approval Workflow** | Self-registered users wait in a `pending` state until an Admin approves them |
| **User Suspension** | Admins can suspend or re-activate any user account |
| **Security Audit Logs** | Every action (login, task create/update/delete, nav events) is timestamped and stored |

### 🛠️ Admin Capabilities
- 👥 Full **User Management** panel — view, approve, suspend, delete users
- 🔍 **Security Audit Trail** — searchable log of all `allowed` and `denied` events
- ✅ **Task Oversight** — Admins can move or delete any non-private task
- 🧑‍💼 **User Provisioning** — Admins can create new users directly with a chosen role

### 🎨 UI / UX
- 🌙 **Dark / Light Mode** with preference persisted to `localStorage`
- 📱 **Fully Responsive** — mobile-first with an animated slide-over sidebar drawer
- ⚡ **Optimistic UI** — task state updates instantly before the DB confirms
- 🎞️ **Smooth Animations** — powered by [Motion](https://motion.dev) (`motion/react`)
- 🔔 **Loading & Error States** — graceful DB connection failure screen with retry

---

## 🧱 Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | [React 19](https://react.dev) |
| **Language** | [TypeScript 5.8](https://www.typescriptlang.org) |
| **Build Tool** | [Vite 6](https://vite.dev) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com) |
| **Database / Backend** | [Supabase](https://supabase.com) (PostgreSQL + RLS) |
| **Animations** | [Motion](https://motion.dev) (`motion/react`) |
| **Icons** | [Lucide React](https://lucide.dev) |
| **AI SDK** | [@google/genai](https://www.npmjs.com/package/@google/genai) |

---

## 🗄️ Database Schema

The app uses three PostgreSQL tables managed via Supabase:

```
┌─────────────────────┐      ┌──────────────────────────────┐
│      profiles       │      │            tasks             │
├─────────────────────┤      ├──────────────────────────────┤
│ id          UUID PK │◄─┐   │ id          UUID PK          │
│ email       TEXT    │  ├───│ created_by  UUID FK          │
│ full_name   TEXT    │  └───│ assigned_to UUID FK nullable │
│ role        ENUM    │      │ title       TEXT             │
│ password_hash TEXT  │      │ description TEXT             │
│ created_at  TIMESTAMPTZ    │ status      ENUM             │
└─────────────────────┘      │ priority    ENUM             │
                             │ due_date    DATE             │
                             │ is_private  BOOLEAN          │
                             │ created_at  TIMESTAMPTZ      │
                             │ updated_at  TIMESTAMPTZ      │
                             └──────────────────────────────┘

┌──────────────────────────────────┐
│        security_audit_logs       │
├──────────────────────────────────┤
│ id         UUID PK               │
│ timestamp  TIMESTAMPTZ           │
│ user_id    TEXT                  │
│ user_email TEXT                  │
│ action     TEXT                  │
│ resource   TEXT                  │
│ status     TEXT (allowed|denied) │
│ details    TEXT                  │
└──────────────────────────────────┘
```

**ENUM Types:**  `task_status` · `task_priority` · `user_role`

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org) ≥ 18
- [npm](https://www.npmjs.com) ≥ 9
- A free [Supabase](https://supabase.com) project

---

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/task-management-system.git
cd task-management-system
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Supabase

#### a) Set up the Database Schema

Open your **Supabase Dashboard → SQL Editor** and run the contents of [`supabase_schema.sql`](./supabase_schema.sql):

```bash
# The file is in the project root
cat supabase_schema.sql
```

> This creates the `profiles`, `tasks`, and `security_audit_logs` tables along with all RLS policies and enum types.

If you need to add the `status` column to existing profiles (e.g., after an upgrade), also run [`supabase_add_status.sql`](./supabase_add_status.sql).

#### b) Create Environment Variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

> 🔑 Find your credentials in **Supabase Dashboard → Project Settings → API**.

### 4. Start the Development Server

```bash
npm run dev
```

The app will be available at **[http://localhost:3000](http://localhost:3000)**.

---

## 📁 Project Structure

```
task-management-system/
├── 📄 index.html                   # App entry point
├── 📄 vite.config.ts               # Vite + React plugin config
├── 📄 tsconfig.json                # TypeScript configuration
├── 📄 supabase_schema.sql          # Full DB schema (run once in Supabase)
├── 📄 supabase_add_status.sql      # Migration: adds user status column
├── 📄 .env                         # 🔒 Your Supabase credentials (not committed)
│
└── src/
    ├── 📄 main.tsx                 # React root render
    ├── 📄 App.tsx                  # Root component — state, auth, routing logic
    ├── 📄 types.ts                 # Shared TypeScript interfaces & enums
    ├── 📄 index.css                # Global styles & Tailwind imports
    ├── 📄 initialData.ts           # Seed/default data helpers
    │
    ├── lib/
    │   └── 📄 supabaseService.ts   # All Supabase DB calls (CRUD + auth helpers)
    │
    └── components/
        ├── 📄 AuthScreen.tsx           # Login & registration UI
        ├── 📄 PendingApprovalScreen.tsx# Waiting room for unapproved users
        ├── 📄 KanbanBoard.tsx          # Drag-and-drop Kanban columns
        ├── 📄 CalendarView.tsx         # Monthly calendar with task events
        ├── 📄 PrivateTasksList.tsx     # Personal private tasks view
        ├── 📄 SecurityAudits.tsx       # Admin audit log viewer
        ├── 📄 UserManagement.tsx       # Admin user management panel
        ├── 📄 MyProfile.tsx            # User profile & name editor
        └── 📄 TaskModal.tsx            # Create / edit task modal dialog
```

---

## 🔑 Authentication Flow

```
 User visits app
       │
       ▼
 ┌─────────────┐    Wrong password    ┌──────────────────┐
 │  Auth Screen │ ──────────────────► │ Audit Log: DENIED │
 │ Login / Reg  │                     └──────────────────┘
 └──────┬──────┘
        │ Correct credentials
        ▼
 ┌──────────────────┐    status = pending    ┌────────────────────────┐
 │  Check DB Status  │ ──────────────────►  │ Pending Approval Screen │
 └──────────────────┘                        └────────────────────────┘
        │ status = active
        ▼
 ┌──────────────┐
 │  Main App     │  (role-gated: admin | member)
 └──────────────┘
```

**First user to register automatically becomes an Admin** and is immediately active — no approval needed.

---

## 🛡️ Role Permissions Matrix

| Action | Admin | Member (Owner) | Member (Assignee) | Member (Other) |
|---|:---:|:---:|:---:|:---:|
| View public tasks | ✅ | ✅ | ✅ | ✅ |
| View private tasks | ❌ | ✅ | ❌ | ❌ |
| Create tasks | ✅ | ✅ | ✅ | ✅ |
| Edit public task | ✅ | ✅ | ✅ | ❌ |
| Delete public task | ✅ | ✅ | ❌ | ❌ |
| Edit private task | ❌ | ✅ | ❌ | ❌ |
| Delete private task | ❌ | ✅ | ❌ | ❌ |
| Approve users | ✅ | ❌ | ❌ | ❌ |
| Suspend users | ✅ | ❌ | ❌ | ❌ |
| Delete users | ✅ | ❌ | ❌ | ❌ |
| View audit logs | ✅ | ❌ | ❌ | ❌ |
| View User Management | ✅ | ❌ | ❌ | ❌ |

---

## 🧩 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server at `http://localhost:3000` |
| `npm run build` | Build for production to `./dist` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type checks |
| `npm run clean` | Remove `dist/` and `server.js` |

---

## ⚙️ Environment Variables

| Variable | Required | Description |
|---|:---:|---|
| `VITE_SUPABASE_URL` | ✅ | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | ✅ | Your Supabase project's `anon` public key |

> ⚠️ **Never** commit your `.env` file. It is already listed in `.gitignore`.

---

## 📋 Audit Log Action Types

The security audit system records the following event types:

| Action | Trigger |
|---|---|
| `USER_REGISTER` | New user registration |
| `USER_LOGIN` | Successful or failed login attempt |
| `USER_LOGOUT` | Session termination |
| `USER_APPROVE` | Admin approves a pending user |
| `USER_STATUS_UPDATE` | Admin suspends or re-activates a user |
| `USER_UPDATE` | Profile name change |
| `USER_DELETE` | Admin permanently deletes a user |
| `TASK_CREATE` | New task created |
| `TASK_UPDATE` | Task properties or status changed |
| `TASK_DELETE` | Task deleted |
| `VIEW_NAVIGATE` | User navigates between views |

---

## 🤝 Contributing

Contributions are welcome! Here's how to get started:

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feat/your-feature-name`
3. **Commit** your changes: `git commit -m 'feat: add amazing feature'`
4. **Push** to your branch: `git push origin feat/your-feature-name`
5. **Open** a Pull Request

Please make sure to run `npm run lint` before submitting.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

Made with ❤️ using **React**, **TypeScript**, and **Supabase**

<br/>

⭐ **Star this repo** if you find it useful!

</div>
