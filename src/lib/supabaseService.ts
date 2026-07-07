/**
 * supabaseService.ts
 * All database operations for the Task Management System.
 * Maps between Supabase snake_case columns and app camelCase types.
 */

import { supabase } from './supabase';
import { UserProfile, Task, SecurityAuditLog, UserRole, UserStatus, TaskStatus, TaskPriority } from '../types';

// ─────────────────────────────────────────────
// PASSWORD HASHING (SHA-256 via Web Crypto API)
// ─────────────────────────────────────────────

export async function hashPassword(password: string): Promise<string> {
  // crypto.subtle requires a secure context (HTTPS). In dev (HTTP) some
  // browsers expose it via globalThis.crypto; fall back to a simple
  // deterministic hash so the app still works during local development.
  const subtle =
    (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) ||
    (typeof window !== 'undefined' && window.crypto?.subtle) ||
    null;

  if (subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  // Fallback: simple djb2-style hash (dev only – not cryptographically secure)
  let hash = 5381;
  for (let i = 0; i < password.length; i++) {
    hash = (hash * 33) ^ password.charCodeAt(i);
  }
  return (hash >>> 0).toString(16).padStart(8, '0').repeat(8);
}

// ─────────────────────────────────────────────
// TYPE MAPPERS
// ─────────────────────────────────────────────

function mapRowToProfile(row: any): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role as UserRole,
    status: (row.status ?? 'active') as UserStatus,
    passwordHash: row.password_hash ?? '',
    createdAt: row.created_at,
  };
}

function mapRowToTask(row: any): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    status: row.status as TaskStatus,
    priority: row.priority as TaskPriority,
    dueDate: row.due_date ?? '',
    isPrivate: row.is_private,
    createdBy: row.created_by,
    assignedTo: row.assigned_to ?? null,
    createdAt: row.created_at,
  };
}

function mapRowToLog(row: any): SecurityAuditLog {
  return {
    id: row.id,
    timestamp: row.timestamp,
    userId: row.user_id,
    userEmail: row.user_email,
    action: row.action,
    resource: row.resource,
    status: row.status as 'allowed' | 'denied',
    details: row.details,
  };
}

// ─────────────────────────────────────────────
// PROFILES
// ─────────────────────────────────────────────

export async function fetchProfiles(): Promise<UserProfile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[Supabase] fetchProfiles error:', error.message);
    throw error;
  }
  return (data ?? []).map(mapRowToProfile);
}

export async function createProfile(
  id: string,
  email: string,
  fullName: string,
  role: UserRole,
  passwordHash: string,
  status: UserStatus = 'pending'
): Promise<UserProfile> {
  const { data, error } = await supabase
    .from('profiles')
    .insert([{ id, email, full_name: fullName, role, password_hash: passwordHash, status }])
    .select()
    .single();

  if (error) {
    console.error('[Supabase] createProfile error:', error.message);
    throw error;
  }
  return mapRowToProfile(data);
}

export async function updateProfileName(id: string, fullName: string): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ full_name: fullName })
    .eq('id', id);

  if (error) {
    console.error('[Supabase] updateProfileName error:', error.message);
    throw error;
  }
}

export async function approveUser(id: string): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ status: 'active' })
    .eq('id', id);

  if (error) {
    console.error('[Supabase] approveUser error:', error.message);
    throw error;
  }
}

export async function updateUserStatus(id: string, status: UserStatus): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ status })
    .eq('id', id);

  if (error) {
    console.error('[Supabase] updateUserStatus error:', error.message);
    throw error;
  }
}

export async function deleteProfile(id: string): Promise<void> {
  const { error } = await supabase.from('profiles').delete().eq('id', id);
  if (error) {
    console.error('[Supabase] deleteProfile error:', error.message);
    throw error;
  }
}

// ─────────────────────────────────────────────
// TASKS
// ─────────────────────────────────────────────

export async function fetchTasks(): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[Supabase] fetchTasks error:', error.message);
    throw error;
  }
  return (data ?? []).map(mapRowToTask);
}

export async function createTask(task: Omit<Task, 'id' | 'createdAt'>): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .insert([
      {
        title: task.title,
        description: task.description,
        status: task.status,
        priority: task.priority,
        due_date: task.dueDate || null,
        is_private: task.isPrivate,
        created_by: task.createdBy,
        assigned_to: task.assignedTo || null,
      },
    ])
    .select()
    .single();

  if (error) {
    console.error('[Supabase] createTask error:', error.message);
    throw error;
  }
  return mapRowToTask(data);
}

export async function updateTask(
  id: string,
  updates: Partial<Omit<Task, 'id' | 'createdAt' | 'createdBy'>>
): Promise<Task> {
  const payload: Record<string, any> = {};
  if (updates.title !== undefined) payload.title = updates.title;
  if (updates.description !== undefined) payload.description = updates.description;
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.priority !== undefined) payload.priority = updates.priority;
  if (updates.dueDate !== undefined) payload.due_date = updates.dueDate || null;
  if (updates.isPrivate !== undefined) payload.is_private = updates.isPrivate;
  if (updates.assignedTo !== undefined) payload.assigned_to = updates.assignedTo || null;

  const { data, error } = await supabase
    .from('tasks')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('[Supabase] updateTask error:', error.message);
    throw error;
  }
  return mapRowToTask(data);
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase.from('tasks').delete().eq('id', id);
  if (error) {
    console.error('[Supabase] deleteTask error:', error.message);
    throw error;
  }
}

// ─────────────────────────────────────────────
// SECURITY AUDIT LOGS
// ─────────────────────────────────────────────

export async function fetchAuditLogs(): Promise<SecurityAuditLog[]> {
  const { data, error } = await supabase
    .from('security_audit_logs')
    .select('*')
    .order('timestamp', { ascending: false });

  if (error) {
    console.error('[Supabase] fetchAuditLogs error:', error.message);
    throw error;
  }
  return (data ?? []).map(mapRowToLog);
}

export async function createAuditLog(log: Omit<SecurityAuditLog, 'id'>): Promise<void> {
  const { error } = await supabase.from('security_audit_logs').insert([
    {
      timestamp: log.timestamp,
      user_id: log.userId,
      user_email: log.userEmail,
      action: log.action,
      resource: log.resource,
      status: log.status,
      details: log.details,
    },
  ]);

  if (error) {
    // Non-fatal: don't block user actions if audit log fails
    console.error('[Supabase] createAuditLog error:', error.message);
  }
}
