export type UserRole = 'admin' | 'member';
export type UserStatus = 'pending' | 'active' | 'suspended';
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
  passwordHash: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD format
  isPrivate: boolean;
  createdBy: string; // User ID
  assignedTo: string | null; // User ID or null
  createdAt: string;
}

export interface SecurityAuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userEmail: string;
  action: string;
  resource: string;
  status: 'allowed' | 'denied';
  details: string;
}
