export type UserRole = 'Administrator' | 'Agent' | 'End User';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  originalRole?: UserRole;
  department: string;
  createdAt: string;
  profileImage?: string;
  isActive?: boolean; // Activate/Deactivate support
}

export interface Attachment {
  name: string;
  type: string;
  size: number;
  parsedContent?: string;
  url?: string;
}

export interface ClassificationData {
  category: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  sentiment: 'Satisfied / Positive' | 'Neutral / Professional' | 'Frustrated / Irritated';
  assignmentGroup: string;
  confidence: number;
  rootCause: string;
  solutions: string[];
  articles: string[];
  modelVersion?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'agent' | 'admin';
  content: string;
  createdAt: string;
  isClassification?: boolean;
  classificationData?: ClassificationData;
  attachments?: Attachment[];
  senderName?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: string;
  userId: string;
  mode: 'classification' | 'assistant';
  isDeleted?: boolean;
}

export interface TicketMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  content: string;
  createdAt: string;
  attachments?: Attachment[];
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  createdBy: string; // user name/email
  createdById?: string; // user ID
  createdAt: string;
  category: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  sentiment: string;
  confidence: number;
  assignmentGroup: string;
  rootCause: string;
  solutions: string[];
  attachmentName?: string;
  attachments?: Attachment[];
  
  // RBAC Assignment fields
  assignedAgentId?: string;
  assignedAgentName?: string;
  notes?: string;
  resolutionNotes?: string;
  escalationRequested?: boolean;
  escalationReason?: string;
  messages?: TicketMessage[]; // Real-time chat between assigned End User & Agent
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  ticketId?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface DashboardStats {
  totalTickets: number;
  openTickets: number;
  resolvedTickets: number;
  criticalTickets: number;
  accuracy: number; // percentage
  aiUsageSeconds: number;
  categoryDistribution: { name: string; value: number }[];
  ticketTrends: { month: string; raised: number; resolved: number }[];
  recentActivity: { id: string; user: string; action: string; time: string; type: 'ticket' | 'system' | 'auth' }[];
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  aiModel: string;
  responseLength: 'short' | 'detailed' | 'comprehensive';
  confidenceThreshold: number;
  notifications: {
    email: boolean;
    push: boolean;
  };
  security: {
    twoFactor: boolean;
    sessionTimeout: number; // in minutes
  };
}

