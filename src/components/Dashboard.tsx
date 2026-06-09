import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, Bar as RechartsBar, AreaChart, Area, PieChart, Pie, Cell, Tooltip, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Legend 
} from 'recharts';
import { 
  Ticket, Activity, Percent, Clock, AlertTriangle, CheckCircle, 
  RefreshCw, Send, Shield, Users, UserCheck, 
  Edit3, Trash2, HelpCircle, Save, Plus, Grid, ListTodo, 
  FileText, BadgeCheck, AlertCircle, Sparkles, Sliders, ChevronDown, 
  Bell, Check, X, ShieldAlert, ArrowRight, Paperclip, MessageSquare, 
  UserPlus, Ban, Search, Link as LinkIcon
} from 'lucide-react';
import { DashboardStats, Ticket as TicketType, User as UserType, UserRole, Notification, AuditLog, TicketMessage, Attachment } from '../types';

interface DashboardProps {
  onRefreshTrigger?: () => void;
  currentUser: UserType | null;
  onUpdateUser: (user: UserType) => void;
}

export default function Dashboard({ onRefreshTrigger, currentUser, onUpdateUser }: DashboardProps) {
  // Stats and System states
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Lists states
  const [users, setUsers] = useState<UserType[]>([]);
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  // Active Admin Tabs
  // "analytics" | "users" | "tickets" | "logs"
  const [adminTab, setAdminTab] = useState<'analytics' | 'users' | 'tickets' | 'logs'>('analytics');

  // Multi-modal notification state
  const [showNotificationMenu, setShowNotificationMenu] = useState(false);

  // User tickets list filters
  const [userTicketFilter, setUserTicketFilter] = useState<'All' | 'Open' | 'In Progress' | 'Resolved' | 'Closed'>('All');

  // Direct Ticket Chat dialog / side-drawer state
  const [selectedChatTicket, setSelectedChatTicket] = useState<TicketType | null>(null);
  const [chatMessageInput, setChatMessageInput] = useState('');
  const [sendingChatMessage, setSendingChatMessage] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Stat Override form states
  const [showOverrideForm, setShowOverrideForm] = useState(false);
  const [formTotal, setFormTotal] = useState(25);
  const [formOpen, setFormOpen] = useState(5);
  const [formResolved, setFormResolved] = useState(20);
  const [formCritical, setFormCritical] = useState(0);
  const [formAccuracy, setFormAccuracy] = useState(96);
  const [formCompute, setFormCompute] = useState(41);
  const [savingOverride, setSavingOverride] = useState(false);

  // Admin user CRUD modal/form states
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserType | null>(null);
  const [userFormName, setUserFormName] = useState('');
  const [userFormEmail, setUserFormEmail] = useState('');
  const [userFormPassword, setUserFormPassword] = useState('');
  const [userFormRole, setUserFormRole] = useState<UserRole>('End User');
  const [userFormDept, setUserFormDept] = useState('Marketing');
  const [userFormActive, setUserFormActive] = useState(true);
  const [savingUserForm, setSavingUserForm] = useState(false);

  // End-user support ticket form fields
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketUrlLink, setTicketUrlLink] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [uploadedAttachments, setUploadedAttachments] = useState<Attachment[]>([]);
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [recentPrediction, setRecentPrediction] = useState<any | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Agent workspace states
  const [activeAgentTicketId, setActiveAgentTicketId] = useState<string | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [escalationReason, setEscalationReason] = useState('');
  const [agentProgressNotes, setAgentProgressNotes] = useState('');
  const [showEscalationForm, setShowEscalationForm] = useState(false);
  const [showResolutionForm, setShowResolutionForm] = useState(false);

  // Search filter
  const [searchTerm, setSearchTerm] = useState('');

  // 1. DATA SYNCHRONIZATION LOAD CORES
  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/dashboard/stats');
      const data = await res.json();
      setStats(data);
      if (data) {
        setFormTotal(data.totalTickets);
        setFormOpen(data.openTickets);
        setFormResolved(data.resolvedTickets);
        setFormCritical(data.criticalTickets);
        setFormAccuracy(data.accuracy);
        setFormCompute(Math.round(data.aiUsageSeconds / 60));
      }
    } catch {
      setError('Failure connecting to analytical telemetry services.');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const res = await fetch('/api/users');
      const data = await res.json();
      setUsers(data || []);
    } catch (err) {
      console.error('Error loading corporate users directory', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchTickets = async () => {
    try {
      setLoadingTickets(true);
      const res = await fetch('/api/tickets');
      const data = await res.json();
      setTickets(data || []);
      
      // If a chat dialog is active for a specific ticket, refresh its logs
      if (selectedChatTicket) {
        const freshTicket = (data || []).find((t: TicketType) => t.id === selectedChatTicket.id);
        if (freshTicket) {
          setSelectedChatTicket(freshTicket);
        }
      }
    } catch (err) {
      console.error('Error fetching tickets', err);
    } finally {
      setLoadingTickets(false);
    }
  };

  const fetchNotifications = async () => {
    if (!currentUser) return;
    try {
      setLoadingNotifications(true);
      const res = await fetch(`/api/notifications?userId=${currentUser.id}`);
      const data = await res.json();
      setNotifications(data || []);
    } catch (err) {
      console.error('Error loading notifications alert logs', err);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const res = await fetch('/api/audit-logs');
      const data = await res.json();
      setAuditLogs(data || []);
    } catch (err) {
      console.error('Error loading audit trial', err);
    }
  };

  const handleManualSync = () => {
    fetchStats();
    fetchTickets();
    fetchNotifications();
    fetchAuditLogs();
    fetchUsers();
    if (onRefreshTrigger) onRefreshTrigger();
  };

  useEffect(() => {
    fetchStats();
    fetchTickets();
    fetchNotifications();
    fetchAuditLogs();
    fetchUsers();
  }, [currentUser?.id]);

  // Keep chat thread auto scrolled to bottom
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedChatTicket?.messages]);

  // Clearance Tier Simulator quick role assignments
  const handleSimulatedRoleChange = async (targetRole: UserRole) => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/user/role', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, role: targetRole })
      });
      const data = await res.json();
      if (data.success) {
        onUpdateUser(data.user);
        handleManualSync();
        // Reset active agent setups
        setActiveAgentTicketId(null);
        setSelectedChatTicket(null);
      }
    } catch (err) {
      console.error('Role modification failed', err);
    }
  };

  // 2. NOTIFICATIONS HANDLERS
  const handleMarkNotificationRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/notifications/${id}/read`, { method: 'PUT' });
      if (res.ok) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      }
    } catch (err) {
      console.error('Failed reading alert', err);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      }
    } catch (err) {
      console.error('Failed reading all alerts', err);
    }
  };

  // 3. TELEMETRY OVERRIDES
  const handleSaveOverrides = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingOverride(true);
      const res = await fetch('/api/dashboard/stats/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          totalTicketsOverride: formTotal,
          openTicketsOverride: formOpen,
          resolvedTicketsOverride: formResolved,
          criticalTicketsOverride: formCritical,
          accuracyOverride: formAccuracy,
          aiUsageSeconds: formCompute * 60
        })
      });
      const data = await res.json();
      if (data.success) {
        setShowOverrideForm(false);
        fetchStats();
        if (onRefreshTrigger) onRefreshTrigger();
      }
    } catch {
      alert('Error communicating custom dashboard overrides.');
    } finally {
      setSavingOverride(false);
    }
  };

  const handleResetTelemetryDefaults = async () => {
    if (!confirm('Revert all customized overrides back to machine status counts?')) return;
    try {
      setSavingOverride(true);
      const res = await fetch('/api/dashboard/stats/reset', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setShowOverrideForm(false);
        fetchStats();
        if (onRefreshTrigger) onRefreshTrigger();
      }
    } catch {
      alert('Error resetting dashboard telemetry.');
    } finally {
      setSavingOverride(false);
    }
  };

  // 4. ADMIN USER & AGENT HANDLERS
  const handleOpenCreateUser = () => {
    setEditingUser(null);
    setUserFormName('');
    setUserFormEmail('');
    setUserFormPassword('');
    setUserFormRole('End User');
    setUserFormDept('Marketing');
    setUserFormActive(true);
    setShowUserModal(true);
  };

  const handleOpenEditUser = (user: UserType) => {
    setEditingUser(user);
    setUserFormName(user.name);
    setUserFormEmail(user.email);
    setUserFormPassword(''); // blank unless changing
    setUserFormRole(user.role);
    setUserFormDept(user.department);
    setUserFormActive(user.isActive ?? true);
    setShowUserModal(true);
  };

  const handleSaveUserFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userFormName || !userFormEmail) return;

    try {
      setSavingUserForm(true);
      const payload = {
        name: userFormName,
        email: userFormEmail,
        password: userFormPassword || undefined,
        role: userFormRole,
        department: userFormDept,
        isActive: userFormActive
      };

      const url = editingUser ? `/api/admin/users/${editingUser.id}` : `/api/admin/users`;
      const method = editingUser ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.success) {
        setShowUserModal(false);
        fetchUsers();
        fetchAuditLogs();
        fetchStats();
      } else {
        alert(data.message || 'Error occurred saving user account.');
      }
    } catch (err) {
      console.error('Error saving user form', err);
    } finally {
      setSavingUserForm(false);
    }
  };

  const handleDeleteUserAccount = async (id: string, name: string) => {
    if (!confirm(`Are you absolutely sure you want to permanently delete Employee ${name}? This action is irreversible.`)) return;
    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchUsers();
        fetchAuditLogs();
        fetchStats();
      }
    } catch (err) {
      console.error('Error deleting account', err);
    }
  };

  const handleToggleUserActiveState = async (user: UserType) => {
    const isNowActive = !(user.isActive ?? true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: isNowActive })
      });
      if (res.ok) {
        fetchUsers();
        fetchAuditLogs();
      }
    } catch (err) {
      console.error('Error changing active account status', err);
    }
  };

  // 5. ADMINISTRATIVE DISPATCH WORKFLOWS
  const handleAssignAgentToTicket = async (ticketId: string, agentId: string, agentName: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/tickets/${ticketId}/assign`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId,
          agentName,
          assignerName: currentUser.name
        })
      });
      if (res.ok) {
        fetchTickets();
        fetchAuditLogs();
        fetchStats();
        fetchNotifications();
      }
    } catch (err) {
      console.error('Failed assigning agent', err);
    }
  };

  const handleAdminCloseTicket = async (ticketId: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/tickets/${ticketId}/close`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ closedBy: currentUser.name })
      });
      if (res.ok) {
        fetchTickets();
        fetchAuditLogs();
        fetchStats();
      }
    } catch (err) {
      console.error('Failed closing ticket', err);
    }
  };

  const handleAdminReopenTicket = async (ticketId: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/tickets/${ticketId}/reopen`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reopenedBy: currentUser.name })
      });
      if (res.ok) {
        fetchTickets();
        fetchAuditLogs();
        fetchStats();
      }
    } catch (err) {
      console.error('Failed reopening ticket', err);
    }
  };

  // 6. END-USER TICKET FILE UPLOAD & CREATION
  const handleDragEvents = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processMockUploadedFile = (uploadedFile: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64Content = reader.result as string;
      const attItem: Attachment = {
        name: uploadedFile.name,
        type: uploadedFile.type,
        size: uploadedFile.size,
        parsedContent: `Extracted content from ${uploadedFile.name}. Document parsed successfully.`,
        url: base64Content
      };
      setUploadedAttachments(prev => [...prev, attItem]);
    };
    reader.readAsDataURL(uploadedFile);
  };

  const handleDropEvent = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processMockUploadedFile(e.dataTransfer.files[0]);
    }
  };

  const handleManualFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processMockUploadedFile(e.target.files[0]);
    }
  };

  const handleRemoveAttachmentItem = (index: number) => {
    setUploadedAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleAddLinkAttachment = () => {
    if (!ticketUrlLink.trim()) return;
    const linkItem: Attachment = {
      name: ticketUrlLink.trim().slice(0, 30) + '...',
      type: 'url',
      size: 0,
      parsedContent: `Referenced link URL: ${ticketUrlLink.trim()}`,
      url: ticketUrlLink.trim()
    };
    setUploadedAttachments(prev => [...prev, linkItem]);
    setTicketUrlLink('');
  };

  const handleCreateTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketTitle.trim() || !ticketDesc.trim()) return;

    try {
      setSubmittingTicket(true);
      setRecentPrediction(null);
      
      const attachmentName = uploadedAttachments.length > 0 ? uploadedAttachments[0].name : undefined;

      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: ticketTitle,
          description: ticketDesc,
          createdBy: currentUser?.name || 'Alex Rover',
          attachmentName,
          attachments: uploadedAttachments.length > 0 ? uploadedAttachments : undefined
        })
      });
      const data = await res.json();
      
      if (data.success) {
        setTicketTitle('');
        setTicketDesc('');
        setUploadedAttachments([]);
        setRecentPrediction(data.mlAnalysis);
        fetchTickets();
        fetchStats();
        fetchNotifications();
        if (onRefreshTrigger) onRefreshTrigger();
      }
    } catch (err) {
      console.error('Error creating ticket', err);
    } finally {
      setSubmittingTicket(false);
    }
  };

  // 7. AGENT ACTIONS PROTOCOLS
  const handleAgentResolveTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAgentTicketId || !resolutionNotes.trim()) return;

    try {
      const res = await fetch(`/api/tickets/${activeAgentTicketId}/resolve`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resolutionNotes,
          solverName: currentUser?.name || 'Support Agent'
        })
      });
      if (res.ok) {
        setShowResolutionForm(false);
        setResolutionNotes('');
        setActiveAgentTicketId(null);
        fetchTickets();
        fetchStats();
        fetchAuditLogs();
      }
    } catch (err) {
      console.error('Error resolving incident', err);
    }
  };

  const handleAgentEscalateTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAgentTicketId || !escalationReason.trim()) return;

    try {
      const res = await fetch(`/api/tickets/${activeAgentTicketId}/escalate`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: escalationReason,
          requestedByName: currentUser?.name || 'Support Agent'
        })
      });
      if (res.ok) {
        setShowEscalationForm(false);
        setEscalationReason('');
        fetchTickets();
        fetchStats();
        fetchAuditLogs();
      }
    } catch (err) {
      console.error('Error escalating incident', err);
    }
  };

  const handleUpdateTicketStatusGeneric = async (ticketId: string, status: string) => {
    try {
      const res = await fetch(`/api/tickets/${ticketId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          modifierName: currentUser?.name
        })
      });
      if (res.ok) {
        fetchTickets();
        fetchAuditLogs();
      }
    } catch (err) {
      console.error('Error updating status', err);
    }
  };

  const handleSaveProgressProgressNotes = async (ticketId: string) => {
    if (!agentProgressNotes.trim()) return;
    try {
      const res = await fetch(`/api/tickets/${ticketId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: agentProgressNotes,
          modifierName: currentUser?.name
        })
      });
      if (res.ok) {
        setAgentProgressNotes('');
        fetchTickets();
        fetchAuditLogs();
        alert('Internal log notes updated successfully.');
      }
    } catch (err) {
      console.error('Error updating progress notes', err);
    }
  };

  // 8. DIRECT TICKET COMMENTS CHATS (USER <-> AGENT)
  const handleSendTicketChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChatTicket || !chatMessageInput.trim() || !currentUser) return;

    try {
      setSendingChatMessage(true);
      const payload = {
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderRole: currentUser.role,
        content: chatMessageInput.trim()
      };

      const res = await fetch(`/api/tickets/${selectedChatTicket.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setChatMessageInput('');
        // Sync local chat with response
        setSelectedChatTicket(data.ticket);
        fetchTickets(); // Sync larger state
      }
    } catch (err) {
      console.error('Error posting ticket message', err);
    } finally {
      setSendingChatMessage(false);
    }
  };

  // Filter systems variables
  const employeesFiltered = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const ticketsFiltered = tickets.filter(t => 
    t.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    t.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
    t.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
    t.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Constants
  const COLORS = ['#6366f1', '#10b981', '#38bdf8', '#a855f7', '#f59e0b', '#f43f5e'];

  return (
    <div className="flex-1 overflow-y-auto bg-[#0A0A0B] p-6 md:p-8 space-y-6 text-white custom-scrollbar font-sans pb-24 relative">
      
      {/* -------------------- DYNAMIC HEADER WITH ALERTS BELL -------------------- */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/5 p-5 rounded-2xl border border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white font-sans">
                Operations Desk
              </h2>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border uppercase tracking-wider ${
                currentUser?.role === 'Administrator' 
                  ? 'bg-purple-500/15 text-purple-300 border-purple-500/30' 
                  : currentUser?.role === 'Agent' 
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' 
                    : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
              }`}>
                {currentUser?.role} View
              </span>
            </div>
            <p className="text-xs text-gray-400 max-w-xl">
              {currentUser?.role === 'Administrator' ? 'Manage global system configurations, user directory, manual dispatch queues, and SLA performance indices.' : ''}
              {currentUser?.role === 'Agent' ? 'Track your active workloads, submit resolutions, request incident escalations, and chat with customers.' : ''}
              {currentUser?.role === 'End User' ? 'File detailed support incidences powered by real-time ML classifier prediction tags, and track your active requests.' : ''}
            </p>
          </div>
        </div>

        {/* Header interactive controls */}
        <div className="flex items-center gap-3.5 flex-wrap self-end sm:self-center">
          
          {/* NOTIFICATION ALERTS DROPDOWN */}
          <div className="relative">
            <button
              id="btn-alerts-bell"
              onClick={() => setShowNotificationMenu(!showNotificationMenu)}
              className="relative p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl cursor-pointer text-gray-400 hover:text-white transition-all"
            >
              <Bell className="w-4 h-4" />
              {notifications.filter(n => !n.isRead).length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 flex items-center justify-center text-[9px] font-bold text-white rounded-full animate-bounce">
                  {notifications.filter(n => !n.isRead).length}
                </span>
              )}
            </button>

            <AnimatePresence>
              {showNotificationMenu && (
                <>
                  {/* Backdrop closer */}
                  <div className="fixed inset-0 z-45" onClick={() => setShowNotificationMenu(false)} />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    className="absolute right-0 mt-2.5 w-80 max-h-96 overflow-y-auto bg-[#111112] border border-white/10 rounded-2xl shadow-2xl z-50 p-4 custom-scrollbar space-y-3"
                  >
                    <div className="flex justify-between items-center pb-2 border-b border-white/5">
                      <span className="text-xs font-semibold text-white">System Alert Alerts</span>
                      {notifications.filter(n => !n.isRead).length > 0 && (
                        <button
                          onClick={handleMarkAllNotificationsRead}
                          className="text-[10px] font-medium text-indigo-400 hover:text-white transition cursor-pointer"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>

                    <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
                      {notifications.length === 0 ? (
                        <p className="text-[11px] text-gray-500 text-center py-6 font-mono">No notifications on file.</p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-2.5 rounded-xl border transition-all text-left space-y-1 ${
                              n.isRead ? 'bg-[#0A0A0B]/20 border-white/5 text-gray-400' : 'bg-white/5 border-indigo-500/20 text-white'
                            }`}
                          >
                            <div className="flex justify-between items-start gap-1">
                              <span className="text-[11px] font-semibold block leading-tight">{n.title}</span>
                              {!n.isRead && (
                                <button
                                  onClick={(e) => handleMarkNotificationRead(n.id, e)}
                                  className="text-[9px] text-indigo-400 hover:text-white shrink-0 font-medium font-mono"
                                  title="Mark Read"
                                >
                                  Read
                                </button>
                              )}
                            </div>
                            <p className="text-[10px] text-gray-400 font-sans leading-normal">{n.message}</p>
                            <span className="text-[8px] font-mono text-gray-500 block leading-none">{new Date(n.createdAt).toLocaleTimeString()}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          <button
            onClick={handleManualSync}
            className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-semibold text-gray-200 hover:text-white transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 animate-pulse" />
            Sync Console
          </button>
        </div>
      </div>

      {/* -------------------- INTEGRATED SIMULATOR ROLE BAR -------------------- */}
      <div className="bg-indigo-950/20 border border-indigo-500/25 p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex items-center gap-2.5">
          <div className="bg-indigo-500/10 p-2 rounded-lg border border-indigo-400/20 text-indigo-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-mono font-bold uppercase tracking-widest text-indigo-300">Clearance Tier Simulator</h4>
            <p className="text-[11px] text-gray-400">Switch current security privileges instantly to experience the dynamic portal dashboards.</p>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-[#0A0A0B]/80 p-1 rounded-lg border border-white/5">
          {(() => {
            const allowedRoles: UserRole[] = [];
            const userRealRole = currentUser?.originalRole || currentUser?.role;
            if (userRealRole === 'Administrator') {
              allowedRoles.push('Administrator', 'Agent', 'End User');
            } else if (userRealRole === 'Agent') {
              allowedRoles.push('Agent', 'End User');
            } else {
              allowedRoles.push('End User');
            }
            return allowedRoles.map((role) => (
              <button
                key={role}
                id={`role-sim-${role.replace(/\s+/g, '-').toLowerCase()}`}
                onClick={() => handleSimulatedRoleChange(role)}
                className={`px-3 py-1.5 rounded-md text-[11px] font-medium tracking-wide transition-all cursor-pointer ${
                  currentUser?.role === role
                    ? 'bg-indigo-600 text-white shadow font-semibold'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {role}
              </button>
            ));
          })()}
        </div>
      </div>

      {/* -------------------------------------------------------------------------- */}
      {/*                               1. USER PORTAL                               */}
      {/* -------------------------------------------------------------------------- */}
      {currentUser?.role === 'End User' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* USER ACTION FORM: CREATE SUPPORT TICKET */}
          <div className="bg-white/5 border border-white/10 p-5 rounded-2xl space-y-4 lg:col-span-5 relative">
            <div className="flex items-center gap-2 pb-2.5 border-b border-white/5">
              <FileText className="w-5 h-5 text-indigo-400" />
              <div>
                <h3 className="text-sm font-semibold text-white">Create Support Request</h3>
                <p className="text-[11px] text-gray-400">Describe symptoms of the issue. Our AI classification engine parses classifications and SLAs instantly.</p>
              </div>
            </div>

            <form onSubmit={handleCreateTicketSubmit} className="space-y-4 pt-1 font-sans">
              <div>
                <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">Incident Summary</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Unable to authenticate with Active Directory on remote VPN proxy"
                  value={ticketTitle}
                  onChange={(e) => setTicketTitle(e.target.value)}
                  className="w-full bg-[#0A0A0B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder-gray-600 font-sans"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">Detailed Symptoms Description</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Provide exact error codes, what steps you were executing, and hardware model..."
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                  className="w-full bg-[#0A0A0B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder-gray-600 custom-scrollbar resize-none font-sans"
                />
              </div>

              {/* ENTER EXTERNAL URL ATTACHMENTS */}
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-0.5">Reference Link / URL Source</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="absolute inset-y-0 left-2.5 flex items-center text-gray-500">
                      <LinkIcon className="w-3 h-3" />
                    </span>
                    <input
                      type="url"
                      placeholder="https://company-drive.corp/error.png"
                      value={ticketUrlLink}
                      onChange={(e) => setTicketUrlLink(e.target.value)}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg pl-8 pr-2 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddLinkAttachment}
                    className="px-2.5 py-1 text-[10px] font-semibold uppercase bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 rounded-lg cursor-pointer transition-all"
                  >
                    Add URL Link
                  </button>
                </div>
              </div>

              {/* DRAG-AND-DROP FILE UPLOADER */}
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-0.5">Attachments (Images, Videos, Files)</label>
                <div
                  onDragEnter={handleDragEvents}
                  onDragOver={handleDragEvents}
                  onDragLeave={handleDragEvents}
                  onDrop={handleDropEvent}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
                    dragActive 
                      ? 'border-indigo-500 bg-indigo-500/10 text-indigo-300' 
                      : 'border-white/10 hover:border-white/20 bg-[#0A0A0B]/40 hover:bg-[#0A0A0B]/70 text-gray-400 hover:text-gray-300'
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    onChange={handleManualFileSelect}
                  />
                  <Paperclip className="w-5 h-5 mx-auto mb-1.5 text-gray-500" />
                  <p className="text-[10px] font-sans">
                    Drag and Drop supporting files here, or <span className="text-indigo-400 underline font-medium">browse local files</span>
                  </p>
                  <p className="text-[8px] text-gray-500 mt-1 uppercase font-mono">PNG, JPG, PDF, MP4, and LOG records</p>
                </div>
              </div>

              {/* LIST OF UPLOADED ATTACHMENTS */}
              {uploadedAttachments.length > 0 && (
                <div className="p-2.5 bg-[#0A0A0B] border border-white/5 rounded-xl space-y-1.5">
                  <span className="text-[9px] uppercase tracking-wider font-mono text-gray-400 block">Uploaded List ({uploadedAttachments.length}):</span>
                  {uploadedAttachments.map((att, i) => (
                    <div key={i} className="flex justify-between items-center text-[10px] bg-white/5 px-2.5 py-1.5 rounded-lg border border-white/5">
                      <div className="flex items-center gap-1.5 truncate">
                        <Paperclip className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        <span className="text-white truncate" title={att.name}>{att.name}</span>
                        {att.size > 0 && (
                          <span className="text-gray-500 font-mono">({Math.round(att.size / 1024)} KB)</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachmentItem(i)}
                        className="text-red-400 hover:text-red-300 font-sans font-bold cursor-pointer transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="submit"
                disabled={submittingTicket}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-semibold text-white tracking-wide cursor-pointer transition-all disabled:bg-indigo-800"
              >
                {submittingTicket ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Submit to Dispatcher Pipelines
              </button>
            </form>

            {/* AI-powered prediction profile built */}
            {recentPrediction && (
              <div className="bg-indigo-950/20 border border-indigo-500/25 p-4 rounded-xl space-y-3.5 animate-fadeIn">
                <div className="flex items-center gap-1 text-[#10b981] font-bold text-xs">
                  <BadgeCheck className="w-4 h-4" />
                  Real-time ML Classifier Profile Drafted:
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <div className="bg-[#0A0A0B] p-2.5 rounded border border-white/5">
                    <span className="text-gray-500 block">Predicted Category:</span>
                    <strong className="text-white text-[11px] block mt-0.5">{recentPrediction.category}</strong>
                  </div>
                  <div className="bg-[#0A0A0B] p-2.5 rounded border border-white/5">
                    <span className="text-gray-500 block">Calculated Urgency:</span>
                    <strong className="text-rose-400 text-[11px] block mt-0.5">{recentPrediction.priority}</strong>
                  </div>
                  <div className="bg-[#0A0A0B] p-2.5 rounded border border-white/5">
                    <span className="text-gray-500 block">Sentiment Valence:</span>
                    <strong className="text-white block mt-0.5">{recentPrediction.sentiment}</strong>
                  </div>
                  <div className="bg-[#0A0A0B] p-2.5 rounded border border-white/5">
                    <span className="text-gray-500 block">Pipeline Confidence:</span>
                    <strong className="text-teal-300 text-[11px] block mt-0.5">{recentPrediction.confidence}% Accuracy Score</strong>
                  </div>
                </div>
                <div className="bg-[#0A0A0B] p-2.5 rounded border border-white/5 text-[10px] space-y-1">
                  <span className="text-indigo-300 font-semibold block">Automatic Routing Group:</span>
                  <p className="text-gray-300 leading-normal">{recentPrediction.assignmentGroup}</p>
                </div>
              </div>
            )}
          </div>

          {/* USER OWN DIRECT INCIDENTS PORTFOLIO */}
          <div className="lg:col-span-7 bg-white/5 border border-white/10 p-5 rounded-2xl space-y-4">
            <div className="flex justify-between items-center pb-2.5 border-b border-white/5 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Ticket className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="text-sm font-semibold text-white">My Live Incident Submissions</h3>
                  <p className="text-[11px] text-gray-400 font-sans">Track SLA metrics, assigned delegates, and access direct live comments chats.</p>
                </div>
              </div>
              
              <div className="flex items-center gap-1 bg-[#0A0A0B]/80 p-0.5 rounded-lg border border-white/5 text-[10px] font-mono">
                {(['All', 'Open', 'In Progress', 'Resolved', 'Closed'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setUserTicketFilter(f)}
                    className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                      userTicketFilter === f ? 'bg-indigo-600 text-white font-bold' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {loadingTickets ? (
              <p className="text-xs text-gray-400 font-mono animate-pulse">Syncing personal incident directory...</p>
            ) : tickets.filter(t => t.createdBy === (currentUser?.name || 'Alex Rover')).length === 0 ? (
              <div className="text-center py-16 border border-dashed border-white/10 rounded-xl text-gray-500 text-xs font-sans">
                <AlertCircle className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                No submitted support incidents on file under your employee signature.
              </div>
            ) : (
              <div className="space-y-3.5 max-h-[580px] overflow-y-auto custom-scrollbar pr-1">
                {tickets
                  .filter(t => t.createdBy === (currentUser?.name || 'Alex Rover'))
                  .filter(t => userTicketFilter === 'All' ? true : t.status === userTicketFilter)
                  .map((t) => (
                    <div key={t.id} className="p-4 bg-[#0A0A0B]/60 hover:bg-[#0A0A0B]/90 rounded-xl border border-white/5 space-y-3 transition-all relative group hover:border-indigo-500/20">
                      
                      {/* Ticket header line */}
                      <div className="flex justify-between items-start gap-2 flex-wrap">
                        <div>
                          <span className="font-mono text-[9px] font-semibold text-gray-500 block">{t.id}</span>
                          <h4 className="text-xs font-semibold text-white leading-tight mt-0.5">{t.title}</h4>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-white/5 text-gray-400 border border-white/5">{t.category}</span>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold border ${
                            t.priority === 'Critical' 
                              ? 'bg-rose-500/15 text-rose-300 border-rose-500/20 font-extrabold animate-pulse' 
                              : t.priority === 'High' 
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/20' 
                                : 'bg-white/5 text-gray-400 border-white/5'
                          }`}>
                            {t.priority}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-medium border ${
                            t.status === 'Resolved' 
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25 font-bold animate-pulse' 
                              : t.status === 'Closed'
                                ? 'bg-white/5 text-gray-500 border-white/10'
                                : 'bg-sky-500/15 text-sky-300 border-sky-500/25'
                          }`}>
                            {t.status}
                          </span>
                        </div>
                      </div>

                      {/* Ticket details description */}
                      <p className="text-[11px] text-gray-400 italic line-clamp-2">"{t.description}"</p>

                      {/* Attachment logs */}
                      {t.attachments && t.attachments.length > 0 && (
                        <div className="flex items-center gap-2 flex-wrap pt-0.5">
                          {t.attachments.map((att, index) => (
                            <div key={index} className="flex items-center gap-1 bg-white/5 border border-white/5 px-2 py-1 rounded text-[9px] text-indigo-300">
                              <Paperclip className="w-3 h-3 text-indigo-400 shrink-0" />
                              <span className="max-w-[120px] truncate">{att.name}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* AI recommendations recommendations */}
                      {t.solutions && t.solutions.length > 0 && (
                        <div className="bg-indigo-950/10 border border-indigo-500/10 p-3 rounded-lg text-[10px] space-y-1">
                          <span className="font-semibold text-indigo-300 flex items-center gap-1">
                            <Sparkles className="w-3 h-3 animate-pulse text-indigo-400" /> Recommended Resolution Path:
                          </span>
                          <ul className="list-disc pl-4 space-y-0.5 text-gray-300 leading-normal">
                            {t.solutions.map((sol, index) => <li key={index}>{sol}</li>)}
                          </ul>
                        </div>
                      )}

                      {/* Resolution details notes */}
                      {t.resolutionNotes && (
                        <div className="bg-emerald-950/15 border border-emerald-500/10 p-3 rounded-lg text-[10px] space-y-1 text-emerald-300">
                          <span className="font-bold flex items-center gap-1 uppercase tracking-wider text-[9px]">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Official Resolve Action:
                          </span>
                          <p className="text-gray-300 leading-normal">Resolution: {t.resolutionNotes}</p>
                        </div>
                      )}

                      {/* Ticket footer with chat link action */}
                      <div className="flex justify-between items-center text-[9px] text-gray-500 pt-2 border-t border-white/5 flex-wrap gap-2">
                        <span>Submitted: <b>{new Date(t.createdAt).toLocaleString()}</b></span>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-400">
                            Representative: <strong>{t.assignedAgentName || 'Awaiting Operations triage'}</strong>
                          </span>
                          <button
                            onClick={() => setSelectedChatTicket(t)}
                            className={`flex items-center gap-1 px-3 py-1 font-semibold rounded-lg transition-all text-[10px] ${
                              t.assignedAgentId 
                                ? 'bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/20' 
                                : 'bg-white/5 text-gray-400 cursor-not-allowed'
                            }`}
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Comment Chats ({t.messages?.length || 0})
                          </button>

                          {t.status === 'Resolved' && (
                            <button
                              onClick={() => handleUpdateTicketStatusGeneric(t.id, 'Closed')}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 font-semibold text-white rounded-lg text-[10px] transition cursor-pointer"
                            >
                              Close Ticket
                            </button>
                          )}
                          {(t.status === 'Resolved' || t.status === 'Closed') && (
                            <button
                              onClick={() => handleAdminReopenTicket(t.id)}
                              className="px-2.5 py-1 bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/25 rounded-lg text-[10px] transition cursor-pointer"
                            >
                              Reopen
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------------- */}
      {/*                               2. AGENT PORTAL                              */}
      {/* -------------------------------------------------------------------------- */}
      {currentUser?.role === 'Agent' && (
        <div className="space-y-6">
          
          {/* STAFF WORKLOAD OVERVIEWS STATS */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-[#111112] border border-white/10 p-4 rounded-xl">
              <span className="text-[9px] text-gray-500 uppercase tracking-widest font-mono font-medium block">My Pending Workload</span>
              <span className="text-xl md:text-2xl font-bold font-sans mt-0.5 block text-white">
                {tickets.filter(t => t.assignedAgentId === currentUser.id && t.status !== 'Resolved' && t.status !== 'Closed').length} Active
              </span>
            </div>
            <div className="bg-[#111112] border border-white/10 p-4 rounded-xl">
              <span className="text-[9px] text-gray-500 uppercase tracking-widest font-mono font-medium block">Urgent Action Queues</span>
              <span className="text-xl md:text-2xl font-bold font-sans mt-0.5 block text-rose-400">
                {tickets.filter(t => t.assignedAgentId === currentUser.id && t.priority === 'Critical' && t.status !== 'Resolved').length} Critical Cases
              </span>
            </div>
            <div className="bg-[#111112] border border-white/10 p-4 rounded-xl">
              <span className="text-[9px] text-gray-500 uppercase tracking-widest font-mono font-medium block">Resolved Record Count</span>
              <span className="text-xl md:text-2xl font-bold font-sans mt-0.5 block text-teal-400">
                {tickets.filter(t => t.assignedAgentId === currentUser.id && t.status === 'Resolved').length} Resolved
              </span>
            </div>
            <div className="bg-[#111112] border border-white/10 p-4 rounded-xl">
              <span className="text-[9px] text-gray-500 uppercase tracking-widest font-mono font-medium block">General Escalated Pending</span>
              <span className="text-xl md:text-2xl font-bold font-sans mt-0.5 block text-indigo-400">
                {tickets.filter(t => t.assignedAgentId === currentUser.id && t.escalationRequested).length} Escalated
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* LEFT COLUMN: ASSIGNED INCIDENTS LIST */}
            <div className="lg:col-span-6 bg-white/5 border border-white/10 p-5 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 pb-2.5 border-b border-white/5">
                <ListTodo className="w-5 h-5 text-teal-400" />
                <div>
                  <h3 className="text-sm font-semibold text-white">My Assigned Incidents</h3>
                  <p className="text-[11px] text-gray-400 font-sans">Queue of employee issues assigned to your engineering segment.</p>
                </div>
              </div>

              {tickets.filter(t => t.assignedAgentId === currentUser.id).length === 0 ? (
                <p className="text-xs text-gray-500 font-sans py-8 text-center">No assigned tickets found. Great job, you are fully caught up!</p>
              ) : (
                <div className="space-y-3 max-h-[550px] overflow-y-auto custom-scrollbar pr-1">
                  {tickets
                    .filter(t => t.assignedAgentId === currentUser.id)
                    .map(t => (
                      <div
                        key={t.id}
                        onClick={() => {
                          setActiveAgentTicketId(t.id);
                          setAgentProgressNotes(t.notes || '');
                        }}
                        className={`p-4 bg-[#0A0A0B]/60 rounded-xl border transition-all cursor-pointer text-left space-y-2.5 ${
                          activeAgentTicketId === t.id 
                            ? 'border-teal-500 bg-[#0A0A0B]/95 shadow' 
                            : 'border-white/5 hover:border-white/10 hover:bg-[#0A0A0B]/85'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <span className="text-[9px] font-mono text-gray-500 block">{t.id}</span>
                            <h4 className="text-xs font-semibold text-white leading-tight">{t.title}</h4>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[8px] font-mono font-bold border uppercase ${
                            t.priority === 'Critical' ? 'bg-rose-500/10 text-rose-300 border-rose-500/20 font-extrabold animate-pulse' : 'bg-white/5 text-gray-300 border-white/10'
                          }`}>
                            {t.priority}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-400 italic line-clamp-1">"{t.description}"</p>
                        <div className="flex justify-between items-center text-[9px] text-gray-500 leading-none pt-1">
                          <span>User: <strong>{t.createdBy}</strong></span>
                          <span className={`px-2 py-0.5 rounded text-[8px] font-bold ${
                            t.status === 'Resolved' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-sky-500/10 text-sky-400'
                          }`}>{t.status}</span>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: ACTIVE INCIDENT REPAIR DECK */}
            <div className="lg:col-span-6 bg-[#111112] border border-white/10 p-5 rounded-2xl relative space-y-5">
              {activeAgentTicketId ? (
                (() => {
                  const activeTkt = tickets.find(t => t.id === activeAgentTicketId);
                  if (!activeTkt) return <p className="text-xs text-gray-400">Loading incident record credentials.</p>;

                  return (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                      
                      {/* Ticket title and category */}
                      <div className="space-y-1 pb-3 border-b border-white/5">
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-[10px] font-mono text-indigo-400 font-bold block">{activeTkt.id}</span>
                          {activeTkt.escalationRequested && (
                            <span className="px-2 py-0.5 bg-red-600/15 text-red-400 border border-red-500/20 text-[8px] font-bold rounded uppercase tracking-wider animate-pulse flex items-center gap-1 font-mono">
                              <ShieldAlert className="w-3 h-3" /> Escalation Pending
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-semibold text-white leading-snug">{activeTkt.title}</h3>
                        <p className="text-[11px] text-gray-400 leading-relaxed pt-1 select-text">Symptom details: "{activeTkt.description}"</p>
                        
                        {activeTkt.attachments && activeTkt.attachments.length > 0 && (
                          <div className="flex items-center gap-2 flex-wrap pt-2">
                            {activeTkt.attachments.map((att, index) => (
                              <a
                                key={index}
                                href={att.url}
                                download={att.name}
                                className="flex items-center gap-1.5 bg-white/5 border border-white/5 px-2.5 py-1 rounded text-[9px] text-indigo-300 hover:bg-white/10 hover:text-white transition-all"
                              >
                                <Paperclip className="w-3 h-3 text-indigo-400" />
                                <span className="max-w-[150px] truncate">{att.name}</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* AI recommendations model recommended tags */}
                      <div className="bg-indigo-950/15 border border-indigo-500/20 p-4 rounded-xl space-y-2">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-indigo-300 font-bold block flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" /> AI Prediction Centroid Parameters
                        </span>
                        <div className="grid grid-cols-2 gap-2 text-[10px] pt-1">
                          <div>
                            <span className="text-gray-500">Predicted Category:</span>
                            <span className="block font-semibold text-white">{activeTkt.category} ({activeTkt.confidence}% match)</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Predicted Sentiment:</span>
                            <span className="block font-semibold text-white">{activeTkt.sentiment}</span>
                          </div>
                        </div>
                        {activeTkt.solutions && activeTkt.solutions.length > 0 && (
                          <div className="text-[10px] space-y-1 pt-1.5 border-t border-indigo-500/10">
                            <span className="font-semibold text-indigo-200">Recommended Resolution Path:</span>
                            <ul className="list-disc pl-4 space-y-0.5 text-gray-300">
                              {activeTkt.solutions.map((sol, index) => <li key={index}>{sol}</li>)}
                            </ul>
                          </div>
                        )}
                      </div>

                      {/* Resolution details notes on ticket */}
                      {activeTkt.notes && (
                        <div className="p-3 bg-[#0A0A0B]/80 rounded-xl border border-white/5 text-[10px] space-y-1">
                          <span className="text-[9px] uppercase tracking-wider text-gray-500 font-mono font-bold block">Internal Progress Logs:</span>
                          <p className="text-gray-300 leading-normal italic font-sans">"{activeTkt.notes}"</p>
                        </div>
                      )}

                      {/* ACTIVE ACTION PANEL BAR */}
                      <div className="space-y-3 pt-2">
                        <h4 className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block font-bold">Workspace Resolution Tools:</h4>
                        
                        <div className="flex gap-2.5 flex-wrap">
                          {activeTkt.status !== 'Resolved' && activeTkt.status !== 'Closed' ? (
                            <>
                              <button
                                onClick={() => {
                                  setResolutionNotes('');
                                  setShowResolutionForm(true);
                                }}
                                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-[10.5px] font-bold text-white transition-all cursor-pointer shadow"
                              >
                                <CheckCircle className="w-3.5 h-3.5" /> Mark Resolved
                              </button>
                              
                              <button
                                onClick={() => {
                                  setEscalationReason('');
                                  setShowEscalationForm(true);
                                }}
                                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-amber-600/10 hover:bg-amber-600/20 text-amber-400 border border-amber-500/20 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" /> Request Escalation
                              </button>
                            </>
                          ) : (
                            <div className="w-full bg-emerald-950/10 border border-emerald-500/25 p-3 rounded-xl text-[10.5px] text-emerald-300 text-center font-bold">
                              This support ticket is marked as completed ({activeTkt.status}).
                            </div>
                          )}
                        </div>

                        {/* Internal notes log comments */}
                        {activeTkt.status !== 'Resolved' && activeTkt.status !== 'Closed' && (
                          <div className="space-y-1.5 pt-1">
                            <label className="text-[10px] uppercase font-mono tracking-wider text-gray-500 block">Progress Log Update (Internal View Only)</label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                placeholder="Progress notes e.g., VPN servers tested, awaiting user confirmation..."
                                value={agentProgressNotes}
                                onChange={(e) => setAgentProgressNotes(e.target.value)}
                                className="flex-1 bg-[#0A0A0B] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500 font-sans"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveProgressProgressNotes(activeTkt.id)}
                                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 font-bold text-white rounded-lg text-xs"
                              >
                                Save Log
                              </button>
                            </div>
                          </div>
                        )}

                        {/* DIRECT MESSAGES COMMENTS THREAD TO CLIENT */}
                        <div className="pt-2 border-t border-white/5">
                          <button
                            onClick={() => setSelectedChatTicket(activeTkt)}
                            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                          >
                            <MessageSquare className="w-4 h-4" />
                            Launch Client Comments Chat ({activeTkt.messages?.length || 0})
                          </button>
                        </div>
                      </div>

                    </motion.div>
                  );
                })()
              ) : (
                <div className="text-center py-24 text-gray-500 text-xs">
                  <Sliders className="w-10 h-10 mx-auto mb-3 text-gray-600 animate-pulse" />
                  Select an active incident support ticket from the queue list to start operations troubleshooting.
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------------- */}
      {/*                               3. ADMIN PORTAL                              */}
      {/* -------------------------------------------------------------------------- */}
      {currentUser?.role === 'Administrator' && (
        <div className="space-y-6">
          
          {/* BENCHMARK OVERVIEW STATS BENTO GRID */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="bg-white/5 backdrop-blur border border-white/10 p-4 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-gray-400 uppercase tracking-wider block font-mono font-medium">Total Volume</span>
                <span className="text-2xl font-bold font-sans mt-1 block">{stats?.totalTickets}</span>
              </div>
              <div className="bg-indigo-600/10 text-indigo-400 px-2.5 py-2.5 rounded-lg border border-white/10">
                <Ticket className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur border border-white/10 p-4 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-gray-400 uppercase tracking-wider block font-mono font-medium">Active Queue</span>
                <span className="text-2xl font-bold font-sans text-sky-400 mt-1 block">{stats?.openTickets}</span>
              </div>
              <div className="bg-sky-600/10 text-sky-400 px-2.5 py-2.5 rounded-lg border border-white/10">
                <Activity className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur border border-white/10 p-4 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-gray-400 uppercase tracking-wider block font-mono font-medium">Resolved Base</span>
                <span className="text-2xl font-bold font-sans text-emerald-400 mt-1 block">{stats?.resolvedTickets}</span>
              </div>
              <div className="bg-emerald-600/10 text-emerald-400 px-2.5 py-2.5 rounded-lg border border-white/10">
                <CheckCircle className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur border border-white/10 p-4 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-gray-400 uppercase tracking-wider block font-mono font-medium">Critical SLA</span>
                <span className="text-2xl font-bold font-sans mt-1 text-rose-400 block">{stats?.criticalTickets}</span>
              </div>
              <div className="bg-rose-600/10 text-rose-400 px-2.5 py-2.5 rounded-lg border border-white/10">
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur border border-white/10 p-4 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-gray-400 uppercase tracking-wider block font-mono font-medium">ML Accuracy</span>
                <span className="text-xl md:text-2xl font-bold font-sans text-teal-300 mt-1 block">{stats?.accuracy}%</span>
              </div>
              <div className="bg-teal-600/10 text-teal-400 px-2.5 py-2.5 rounded-lg border border-white/10">
                <Percent className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur border border-white/10 p-4 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-gray-400 uppercase tracking-wider block font-mono font-medium">Server Compute</span>
                <span className="text-xl font-bold font-mono text-purple-400 mt-1 block">{stats ? Math.round(stats.aiUsageSeconds / 60) : 0}m</span>
              </div>
              <div className="bg-purple-600/10 text-purple-400 px-2.5 py-2.5 rounded-lg border border-white/10">
                <Clock className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* TAB BAR FOR COMPREHENSIVE CONTROL PORTALS */}
          <div className="flex border-b border-white/10 gap-1.5 flex-wrap">
            <button
              onClick={() => setAdminTab('analytics')}
              className={`px-4.5 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                adminTab === 'analytics' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              <Activity className="w-4 h-4 shrink-0" /> Enterprise Analytics
            </button>
            <button
              id="admin-tab-users"
              onClick={() => { setAdminTab('users'); fetchUsers(); }}
              className={`px-4.5 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                adminTab === 'users' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" /> User Directory
            </button>
            <button
              id="admin-tab-tickets"
              onClick={() => { setAdminTab('tickets'); fetchTickets(); }}
              className={`px-4.5 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                adminTab === 'tickets' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              <ListTodo className="w-4 h-4 shrink-0" /> Ticket Operations Desk
            </button>
            <button
              onClick={() => { setAdminTab('logs'); fetchAuditLogs(); }}
              className={`px-4.5 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                adminTab === 'logs' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              <Clock className="w-4 h-4 shrink-0" /> System Audit Logs
            </button>
          </div>

          {/* SEARCH INPUT BAR */}
          <div className="relative max-w-md">
            <span className="absolute inset-y-0 left-3 flex items-center text-gray-500">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search directory registers, descriptions, categories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-indigo-500 font-sans"
            />
          </div>

          {/* -------------------- TAB 1: ANALYTICS CHARTS -------------------- */}
          {adminTab === 'analytics' && stats && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Raised vs Resolved Areas */}
                <div className="lg:col-span-8 bg-white/5 border border-white/10 p-5 rounded-2xl flex flex-col justify-between min-h-[350px]">
                  <div className="mb-4">
                    <h3 className="text-sm font-semibold text-white">IT Incident raised & resolve indices</h3>
                    <p className="text-xs text-gray-400 font-sans">Corporate overview of raised SLA submissions vs closed ticket bases.</p>
                  </div>
                  <div className="flex-1 min-h-[220px]">
                    <ResponsiveContainer width="100%" height={230}>
                      <AreaChart data={stats.ticketTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorRaised" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25}/>
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="month" stroke="#9ca3af" fontSize={11} tickLine={false} />
                        <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: '#111112', borderColor: 'rgba(255,255,255,0.1)', color: '#fff', fontSize: 12, borderRadius: 8 }} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                        <Area type="monotone" name="Raised SLA Tickets" dataKey="raised" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRaised)" />
                        <Area type="monotone" name="Resolved Tickets" dataKey="resolved" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorResolved)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Categories Pies Pie */}
                <div className="lg:col-span-4 bg-white/5 border border-white/10 p-5 rounded-2xl flex flex-col justify-between min-h-[350px]">
                  <div>
                    <h3 className="text-sm font-semibold text-white">Incident Category Distribution</h3>
                    <p className="text-xs text-gray-400 font-sans">Automatic ML tagging distribution ratios.</p>
                  </div>
                  <div className="flex-1 flex items-center justify-center min-h-[180px] relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.categoryDistribution}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {stats.categoryDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#111112', borderColor: 'rgba(255,255,255,0.1)', color: '#fff', fontSize: 12, borderRadius: 8 }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute text-center">
                      <span className="text-[9px] font-mono text-gray-500 uppercase tracking-widest block">Accuracy</span>
                      <span className="text-xl font-bold font-sans text-teal-300">{stats.accuracy}%</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-white/5">
                    {stats.categoryDistribution.map((item, index) => (
                      <div key={item.name} className="flex items-center gap-1.5 text-xs text-gray-300">
                        <span className="w-2 rounded-full shrink-0 h-2" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                        <span className="truncate max-w-[100px]">{item.name}</span>
                        <span className="font-mono text-[10px] text-gray-400 ml-auto">({item.value})</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Agent workload and department monitors */}
              <div className="bg-white/5 border border-white/10 p-5 rounded-2xl">
                <h3 className="text-sm font-semibold text-white mb-1.5">Agent support Workload & Departamental Allocation Indices</h3>
                <p className="text-xs text-gray-400 font-sans mb-4">Monitor active assigned uncompleted tickets per agent to maintain healthy dispatch ratios.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {users
                    .filter(u => u.role === 'Agent')
                    .map(ag => {
                      const activeAgTicketsCount = tickets.filter(t => t.assignedAgentId === ag.id && t.status !== 'Resolved' && t.status !== 'Closed').length;
                      return (
                        <div key={ag.id} className="p-3.5 bg-[#0A0A0B]/60 border border-white/5 rounded-xl space-y-2">
                          <div className="flex justify-between items-center">
                            <div>
                              <span className="text-xs font-semibold text-white block truncate">{ag.name}</span>
                              <span className="text-[9px] font-mono text-gray-500 block leading-none pt-0.5">{ag.department}</span>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                              activeAgTicketsCount > 3 ? 'bg-amber-500/10 text-amber-300 border border-amber-500/15' : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/15'
                            }`}>
                              {activeAgTicketsCount} active
                            </span>
                          </div>
                          
                          {/* Workload graphic progress bar */}
                          <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${Math.min((activeAgTicketsCount / 6) * 100, 100)}%` }} />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          )}

          {/* -------------------- TAB 2: SYSTEM USER DIRECTORY (CRUD) -------------------- */}
          {adminTab === 'users' && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-white/5 flex-wrap gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">Authorized Corporate Directory Directories</h3>
                  <p className="text-[11px] text-gray-400 font-sans">Onboard corporate personnel, assign security clearance tiers, and activate/deactivate accounts.</p>
                </div>
                <button
                  onClick={handleOpenCreateUser}
                  className="flex items-center gap-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold cursor-pointer transition-all shadow"
                >
                  <UserPlus className="w-4 h-4" /> Onboard Employee
                </button>
              </div>

              {loadingUsers ? (
                <p className="text-xs text-gray-400 font-mono animate-pulse">Onboarding personnel registers...</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs whitespace-nowrap">
                    <thead>
                      <tr className="border-b border-white/5 text-gray-400 uppercase font-mono text-[9px] tracking-wider">
                        <th className="py-2.5 px-4">Employee Details</th>
                        <th className="py-2.5 px-4">Department Segment</th>
                        <th className="py-2.5 px-4">Clearance Role</th>
                        <th className="py-2.5 px-4">Account Status</th>
                        <th className="py-2.5 px-4 text-center">Manage Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-sans">
                      {employeesFiltered.map((u) => (
                        <tr key={u.id} className="hover:bg-white/5 transition-all">
                          <td className="py-3 px-4 font-medium text-white flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded bg-indigo-600 flex items-center justify-center text-xs font-mono font-bold text-white uppercase shrink-0 border border-white/10">
                              {u.name.split(' ').map(n=>n[0]).join('')}
                            </div>
                            <div>
                              <span className="block font-semibold text-white leading-tight">{u.name}</span>
                              <span className="text-[10px] text-gray-500 font-mono">{u.email}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-gray-400">{u.department}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded font-bold font-mono text-[9px] border ${
                              u.role === 'Administrator' 
                                ? 'bg-purple-500/10 text-purple-300 border-purple-500/15' 
                                : u.role === 'Agent' 
                                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/15' 
                                  : 'bg-indigo-500/10 text-indigo-300 border-indigo-500/15'
                            }`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded font-mono text-[9px] border ${
                              (u.isActive ?? true) 
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                : 'bg-red-500/10 text-red-400 border-red-500/20'
                            }`}>
                              {(u.isActive ?? true) ? 'Active' : 'Suspended'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-center gap-2">
                              {/* Toggle active switch */}
                              <button
                                onClick={() => handleToggleUserActiveState(u)}
                                className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                                  (u.isActive ?? true) 
                                    ? 'bg-red-500/15 text-red-400 border-red-500/20 hover:bg-red-500/25' 
                                    : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/25'
                                }`}
                                title={(u.isActive ?? true) ? 'Deactive Account' : 'Activate Account'}
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => handleOpenEditUser(u)}
                                className="p-1.5 bg-indigo-600/10 hover:bg-indigo-600/25 text-indigo-400 border border-indigo-500/20 rounded-lg transition"
                                title="Edit Details"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => handleDeleteUserAccount(u.id, u.name)}
                                className="p-1.5 bg-red-600/10 hover:bg-red-600/25 text-red-400 border border-red-500/20 rounded-lg transition"
                                title="Erase Record"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* -------------------- TAB 3: TICKET ACTIONS & OPERATIONS DESK -------------------- */}
          {adminTab === 'tickets' && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-white">IT Incident Operations desk</h3>
                <p className="text-[11px] text-gray-400 font-sans">Dispatch engineering delegates manually, trigger escalations, reviews uploads, and close incident threads.</p>
              </div>

              {loadingTickets ? (
                <p className="text-xs text-gray-400 font-mono animate-pulse">Loading tickets registry...</p>
              ) : tickets.length === 0 ? (
                <p className="text-xs text-gray-500 font-mono">No incidents registered on the company database.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/5 text-gray-400 uppercase font-mono text-[9px] tracking-wider">
                        <th className="py-2.5 px-4">Identification</th>
                        <th className="py-2.5 px-4 font-semibold">Incident Details</th>
                        <th className="py-2.5 px-4 font-semibold">Category Tag</th>
                        <th className="py-2.5 px-4 font-semibold">Priority</th>
                        <th className="py-2.5 px-4 font-semibold">Live Status</th>
                        <th className="py-2.5 px-4 font-semibold">Delegate Agent</th>
                        <th className="py-2.5 px-4 text-center">Dispatch Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-sans">
                      {ticketsFiltered.map((it) => (
                        <tr key={it.id} className="hover:bg-white/5 transition-all text-xs">
                          <td className="py-3.5 px-4 font-mono font-bold text-gray-400">{it.id}</td>
                          <td className="py-3.5 px-4 max-w-sm">
                            <span className="block font-semibold text-white truncate leading-tight">{it.title}</span>
                            <span className="text-[10px] text-gray-400 truncate block mt-0.5 font-sans">Filed by: "{it.createdBy}"</span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="bg-white/5 px-2 py-0.5 border border-white/5 rounded font-mono text-[9px]">{it.category}</span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2 py-0.5 rounded font-mono font-bold text-[9px] border uppercase ${
                              it.priority === 'Critical' 
                                ? 'bg-rose-500/10 text-rose-300 border-rose-500/25 animate-pulse' 
                                : it.priority === 'High' 
                                  ? 'bg-amber-500/10 text-amber-300 border-amber-500/15' 
                                  : 'bg-white/5 text-gray-400 border-white/10'
                            }`}>
                              {it.priority}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-semibold border ${
                              it.status === 'Resolved' 
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' 
                                : it.status === 'Closed' 
                                  ? 'bg-white/5 text-gray-500 border-white/5 animate-none'
                                  : 'bg-sky-500/10 text-sky-400 border-sky-500/25'
                            }`}>{it.status}</span>
                          </td>
                          <td className="py-3.5 px-4 font-medium min-w-[190px]">
                            <div className="flex flex-col gap-1.5 font-sans">
                              {it.assignedAgentName ? (
                                <div className="flex items-center gap-1.5 text-emerald-400">
                                  <UserCheck className="w-3.5 h-3.5 shrink-0" />
                                  <span className="font-semibold text-xs text-emerald-300">{it.assignedAgentName}</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 text-amber-400 animate-pulse">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  <span className="text-[11px] font-semibold">Triage Queue / Unassigned</span>
                                </div>
                              )}
                              <select
                                id={`assign-select-${it.id}`}
                                value={it.assignedAgentId || ''}
                                onChange={(e) => {
                                  if (e.target.value === 'unassign') {
                                    handleAssignAgentToTicket(it.id, 'unassign', '');
                                  } else {
                                    const selectedAgent = users.find(u => u.id === e.target.value);
                                    if (selectedAgent) {
                                      handleAssignAgentToTicket(it.id, selectedAgent.id, selectedAgent.name);
                                    }
                                  }
                                }}
                                className="bg-[#0A0A0B]/80 text-gray-300 hover:text-white border border-white/10 hover:border-indigo-500/50 rounded-lg px-2 py-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-indigo-500 max-w-[170px] cursor-pointer font-sans"
                              >
                                <option value="" disabled>{it.assignedAgentId ? 'Reassign Agent' : 'Assign Agent'}</option>
                                {it.assignedAgentId && (
                                  <option value="unassign">-- Unassign Ticket --</option>
                                )}
                                {users
                                  .filter(u => u.role === 'Agent' && (u.isActive ?? true))
                                  .map(ag => (
                                    <option key={ag.id} value={ag.id}>{ag.name} ({ag.department})</option>
                                  ))}
                              </select>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-center gap-2">
                              {/* Comment Chats */}
                              <button
                                onClick={() => setSelectedChatTicket(it)}
                                className="p-1 px-2.5 bg-indigo-600/15 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/20 rounded-lg transition"
                                title="Incident Messages Room"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </button>

                              {/* Force resolve */}
                              {it.status !== 'Resolved' && it.status !== 'Closed' ? (
                                <button
                                  onClick={async () => {
                                    if (confirm('Resolve this incident?')) {
                                      const res = await fetch(`/api/tickets/${it.id}/resolve`, {
                                        method: 'PUT',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ resolutionNotes: 'Resolved operationally by Admin.', solverName: currentUser.name })
                                      });
                                      if (res.ok) fetchTickets();
                                    }
                                  }}
                                  className="p-1 px-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition"
                                  title="Force Resolve"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <>
                                  {it.status !== 'Closed' && (
                                    <button
                                      onClick={() => handleAdminCloseTicket(it.id)}
                                      className="px-2 py-1 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded text-[10px] transition cursor-pointer"
                                    >
                                      Close
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleAdminReopenTicket(it.id)}
                                    className="px-2 py-1 bg-red-600/15 text-red-400 hover:bg-red-500 hover:text-white rounded text-[10px] transition cursor-pointer"
                                  >
                                    Reopen
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* -------------------- TAB 4: SYSTEM AUDIT LOG DIRECTORY -------------------- */}
          {adminTab === 'logs' && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Corporate audit & Compliance trail logs</h3>
                <p className="text-xs text-gray-400 font-sans">Full compliance chronological records of incident dispatches, security level modifications, and resolutions.</p>
              </div>

              <div className="space-y-2.5 max-h-[500px] overflow-y-auto custom-scrollbar font-mono text-[10.5px]">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-3 bg-[#0A0A0B]/60 border border-white/5 rounded-lg flex items-start gap-4 hover:bg-[#0A0A0B] transition-all">
                    <span className="text-gray-500 shrink-0 select-none">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                    <div className="flex-1">
                      <span className="text-indigo-400 font-bold block leading-normal">{log.action}</span>
                      <p className="text-gray-300 mt-0.5 leading-normal select-text">{log.details}</p>
                      <span className="text-gray-500 block text-[9.5px] mt-1">Executor ID: {log.userName} ({log.userId})</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

      {/* -------------------------------------------------------------------------- */}
      {/*                       OVERLAY MODAL: CREATE / EDIT USER MODAL              */}
      {/* -------------------------------------------------------------------------- */}
      <AnimatePresence>
        {showUserModal && currentUser?.role === 'Administrator' && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn font-sans">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#111112] border border-white/10 p-6 rounded-2xl max-w-md w-full space-y-4 shadow-2xl relative"
            >
              <button
                onClick={() => setShowUserModal(false)}
                className="absolute right-4 top-4 p-1 bg-[#0A0A0B] border border-white/5 hover:border-white/15 rounded-lg text-gray-400 hover:text-white cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <h3 className="text-sm font-semibold text-white">{editingUser ? 'Modify Employee Clearance Account' : 'Onboard Employee Clearance Account'}</h3>
                <p className="text-[11px] text-gray-500 font-sans">Configure directory details, security permissions, and department access.</p>
              </div>

              <form onSubmit={handleSaveUserFormSubmit} className="space-y-4">
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">Corporate Full Name</label>
                  <input
                    type="text"
                    required
                    value={userFormName}
                    onChange={(e) => setUserFormName(e.target.value)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">Corporate Email Address</label>
                  <input
                    type="email"
                    required
                    value={userFormEmail}
                    onChange={(e) => setUserFormEmail(e.target.value)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">Account Password {editingUser && '(Leave blank to keep unchanged)'}</label>
                  <input
                    type="password"
                    required={!editingUser}
                    placeholder="••••••••"
                    value={userFormPassword}
                    onChange={(e) => setUserFormPassword(e.target.value)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">Security Role</label>
                    <select
                      value={userFormRole}
                      onChange={(e) => setUserFormRole(e.target.value as UserRole)}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none"
                    >
                      <option value="Administrator">Administrator</option>
                      <option value="Agent">Agent</option>
                      <option value="End User">End User</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">Department Segment</label>
                    <input
                      type="text"
                      required
                      value={userFormDept}
                      onChange={(e) => setUserFormDept(e.target.value)}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Switch switch switch */}
                <div className="flex items-center justify-between p-3.5 bg-white/5 border border-white/5 rounded-xl">
                  <div>
                    <span className="text-xs font-semibold text-white block">Active Signon Privileges</span>
                    <span className="text-[10px] text-gray-400 font-sans block">Allow credentials lookup matching database log keys.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={userFormActive}
                    onChange={(e) => setUserFormActive(e.target.checked)}
                    className="w-4.5 h-4.5 accent-indigo-600 rounded cursor-pointer"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-2 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => setShowUserModal(false)}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 text-xs font-semibold rounded-lg text-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingUserForm}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-505 rounded-lg text-xs font-bold text-white shadow shadow-indigo-600/30 disabled:bg-indigo-800"
                  >
                    {savingUserForm ? 'Processing...' : 'Deploy Credentials'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------- OPERATIONAL MODAL OR OVERLAY: AGENT RESOLVE MODAL -------------------- */}
      <AnimatePresence>
        {showResolutionForm && activeAgentTicketId && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn font-sans">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#111112] border border-white/10 p-5 rounded-2xl max-w-md w-full space-y-4"
            >
              <div>
                <h3 className="text-sm font-semibold text-white">Confirm Incident Resolution</h3>
                <p className="text-[11px] text-gray-500 font-sans">Submit final incident root diagnoses and troubleshooting resolutions to the client.</p>
              </div>

              <form onSubmit={handleAgentResolveTicketSubmit} className="space-y-4">
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">Resolution Summary</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="VPN issue resolved by remapping proxy IP interfaces. Please try connecting to US-West-2 gateway..."
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder-gray-600 custom-scrollbar resize-none font-sans"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowResolutionForm(false)}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 text-xs rounded-lg text-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-xs font-bold rounded-lg text-white font-sans"
                  >
                    Deploy Resolution
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------- OPERATIONAL MODAL OR OVERLAY: AGENT ESCALATION MODAL -------------------- */}
      <AnimatePresence>
        {showEscalationForm && activeAgentTicketId && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn font-sans">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#111112] border border-white/10 p-5 rounded-2xl max-w-md w-full space-y-4"
            >
              <div>
                <h3 className="text-sm font-semibold text-white">Incident Escalation Procedure</h3>
                <p className="text-[11px] text-gray-500 font-sans">Escalate incident clearance levels of this ticket to Tier-3 support administrators.</p>
              </div>

              <form onSubmit={handleAgentEscalateTicketSubmit} className="space-y-4">
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">Reason for Escalation</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Requires LDAP proxy master keys access which is isolated to systems security tier..."
                    value={escalationReason}
                    onChange={(e) => setEscalationReason(e.target.value)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder-gray-600 custom-scrollbar resize-none font-sans"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowEscalationForm(false)}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 text-xs rounded-lg text-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-xs font-bold rounded-lg text-white"
                  >
                    Confirm Escalation
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------- INTERACTIVE OVERLAY PANEL: DIRECT COMMENT MESSAGES (USER <-> AGENT) -------------------- */}
      <AnimatePresence>
        {selectedChatTicket && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex justify-end font-sans">
            {/* Click backdrop closer */}
            <div className="absolute inset-0" onClick={() => setSelectedChatTicket(null)} />

            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-full max-w-lg h-full bg-[#111112] border-l border-white/10 z-10 flex flex-col justify-between p-6 shadow-2xl"
            >
              
              {/* Header */}
              <div className="pb-4.5 border-b border-white/5 shrink-0">
                <button
                  onClick={() => setSelectedChatTicket(null)}
                  className="absolute right-6 top-6 p-1.5 bg-[#0A0A0B] border border-white/10 hover:border-white/20 rounded-xl text-gray-400 hover:text-white cursor-pointer transition-colors"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-mono font-bold text-indigo-400">{selectedChatTicket.id} comments log</span>
                  <h3 className="text-sm font-semibold text-white max-w-[80%] truncate">{selectedChatTicket.title}</h3>
                  <p className="text-[10px] text-gray-400 font-sans">Active conversation segment between Submitter & Assigned Engineering rep.</p>
                </div>
              </div>

              {/* Chat scrolling feed */}
              <div className="flex-1 overflow-y-auto py-5 space-y-4 custom-scrollbar pr-1 min-h-0 bg-[#0A0A0B]/30 rounded-xl border border-white/5 px-3 my-4">
                
                {/* Seed ticket descriptions notes */}
                <div className="p-3 bg-white/5 border border-white/5 text-[11px] rounded-xl text-gray-300 italic">
                  Filed Problem Statement: "{selectedChatTicket.description}"
                </div>

                {(!selectedChatTicket.messages || selectedChatTicket.messages.length === 0) ? (
                  <p className="text-center py-16 text-[10.5px] text-gray-500 font-mono">No comments registered yet. Say hello to initiate contact!</p>
                ) : (
                  selectedChatTicket.messages.map((m) => {
                    const isSelf = m.senderId === currentUser?.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col max-w-[85%] space-y-1 ${isSelf ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                      >
                        <span className="text-[9px] font-mono text-gray-500">{m.senderName} ({m.senderRole})</span>
                        <div
                          className={`p-3 rounded-2xl text-[11.5px] leading-relaxed font-sans ${
                            isSelf 
                              ? 'bg-indigo-600 text-white rounded-tr-none' 
                              : 'bg-white/5 text-gray-200 rounded-tl-none border border-white/5'
                          }`}
                        >
                          {m.content}
                        </div>
                        <span className="text-[8px] font-mono text-gray-500 block leading-none">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Input bar */}
              <form onSubmit={handleSendTicketChatMessage} className="flex gap-2.5 shrink-0 pt-2 border-t border-white/5">
                <input
                  type="text"
                  required
                  placeholder="Type updates or communications concerning this incident..."
                  value={chatMessageInput}
                  onChange={(e) => setChatMessageInput(e.target.value)}
                  className="flex-1 bg-[#0A0A0B] border border-white/10 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-indigo-500 font-sans text-white focus:ring-1 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={sendingChatMessage}
                  className="px-4.5 py-2.5 bg-indigo-600 hover:bg-indigo-505 rounded-xl font-bold text-white transition hover:scale-[1.01] flex items-center justify-center shrink-0 cursor-pointer disabled:bg-indigo-800"
                >
                  {sendingChatMessage ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------------------- */}
      {/* -------------------- ADMIN MANUAL OVERRIDES TRIGGER CONTROLS ------------ */}
      {/* -------------------------------------------------------------------------- */}
      {currentUser?.role === 'Administrator' && (
        <div className="pt-2 border-t border-white/5 flex justify-end">
          <button
            onClick={() => setShowOverrideForm(!showOverrideForm)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/25 rounded-lg text-[10.5px] font-semibold cursor-pointer transition-all"
          >
            <Sliders className="w-3.5 h-3.5" />
            Manual Telemetry Metric Configs
          </button>
        </div>
      )}

      {/* Collapsible Overrides form */}
      <AnimatePresence>
        {showOverrideForm && currentUser?.role === 'Administrator' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleSaveOverrides} className="bg-white/5 border border-indigo-500/25 p-5 rounded-2xl space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <Edit3 className="w-4.5 h-4.5 text-indigo-400" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider">Manual Telemetry Override Configurator</h3>
                </div>
                <button
                  type="button"
                  onClick={handleResetTelemetryDefaults}
                  disabled={savingOverride}
                  className="px-2.5 py-1 text-[9px] font-mono font-bold uppercase bg-red-950/40 text-red-400 hover:text-white border border-red-500/20 rounded cursor-pointer"
                >
                  Defaults
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 font-mono text-xs">
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">Total Volume</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formTotal}
                    onChange={(e) => setFormTotal(parseInt(e.target.value) || 0)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">Active Queue</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formOpen}
                    onChange={(e) => setFormOpen(parseInt(e.target.value) || 0)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">Resolved Base</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formResolved}
                    onChange={(e) => setFormResolved(parseInt(e.target.value) || 0)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">Critical SLA</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formCritical}
                    onChange={(e) => setFormCritical(parseInt(e.target.value) || 0)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">ML Accuracy (%)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={formAccuracy}
                    onChange={(e) => setFormAccuracy(parseInt(e.target.value) || 0)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-teal-300 font-bold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-1">Compute (Min)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formCompute}
                    onChange={(e) => setFormCompute(parseInt(e.target.value) || 0)}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setShowOverrideForm(false)}
                  className="px-3.5 py-1.5 bg-white/5 hover:bg-white/10 text-xs rounded-lg text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingOverride}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-xs font-semibold text-white shadow"
                >
                  Save Metrics Updates
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
