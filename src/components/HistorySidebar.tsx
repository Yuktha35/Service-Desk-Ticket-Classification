import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, MessageSquare, BarChart3, History, Settings as SettingsIcon, 
  User as UserIcon, LogOut, ChevronLeft, ChevronRight, Search, Trash2, 
  RotateCcw, Menu, Sparkles, X, ShieldAlert, ArchiveRestore
} from 'lucide-react';
import { ChatSession, User } from '../types';

interface HistorySidebarProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: (mode: 'classification' | 'assistant') => void;
  onDeleteSession: (id: string) => void;
  onRestoreSession: (id: string) => void;
  currentPage: 'chat' | 'dashboard' | 'settings' | 'account';
  onNavigate: (page: 'chat' | 'dashboard' | 'settings' | 'account') => void;
  currentUser: User | null;
  onLogout: () => void;
}

export default function HistorySidebar({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewSession,
  onDeleteSession,
  onRestoreSession,
  currentPage,
  onNavigate,
  currentUser,
  onLogout
}: HistorySidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Show active chats vs draft/ soft-deleted items (Trash/Recycle Bin view)
  const [showTrashBin, setShowTrashBin] = useState(false);
  
  // Mobile Hamburger view controls
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // New Chat options toggle popover
  const [showNewConvoOptions, setShowNewConvoOptions] = useState(false);

  // Filter sessions based on search & trash toggles
  const filteredSessions = sessions.filter(session => {
    // Treat as deleted if it doesn't match active list
    const matchesTrash = showTrashBin ? session.isDeleted : !session.isDeleted;
    const matchesSearch = session.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch && matchesTrash;
  });

  const handleSelectChatLink = (id: string) => {
    onSelectSession(id);
    onNavigate('chat');
    setIsMobileOpen(false);
  };

  const handlePlusCreate = (mode: 'classification' | 'assistant') => {
    onNewSession(mode);
    onNavigate('chat');
    setShowNewConvoOptions(false);
    setIsMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#111112] text-white border-r border-white/10 select-none">
      
      {/* Brand Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#111112]">
        {!isCollapsed ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2"
          >
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white border border-white/10">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-sans font-bold tracking-tight text-white block">
              Smart Desk <span className="text-indigo-400 font-mono">AI</span>
            </span>
          </motion.div>
        ) : (
          <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white border border-white/10 mx-auto">
            <Sparkles className="w-4.5 h-4.5" />
          </div>
        )}

        {/* Collapse Button (Desktop Only) */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden md:flex p-1 hover:bg-white/5 rounded-lg text-gray-400 hover:text-white transition-colors cursor-pointer"
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Dynamic Option list */}
      <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5 custom-scrollbar">
        
        {/* CREATE NEW CONVO MULTI-OPTIONS */}
        <div className="relative">
          <button
            onClick={() => setShowNewConvoOptions(!showNewConvoOptions)}
            id="btn-sidebar-new-convo"
            className={`w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-sans text-xs font-semibold py-2.5 px-3 rounded-xl shadow shadow-indigo-600/10 hover:scale-101 transition-all duration-150 cursor-pointer flex items-center gap-2 ${
              isCollapsed ? 'justify-center' : 'justify-start'
            }`}
          >
            <Plus className="w-4.5 h-4.5" />
            {!isCollapsed && <span>New Session</span>}
          </button>

          {/* New Convo Hover selector options */}
          <AnimatePresence>
            {showNewConvoOptions && !isCollapsed && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute left-0 right-0 mt-2 bg-[#111112] border border-white/10 rounded-xl shadow-2xl p-2.5 space-y-1.5 z-40 font-sans text-xs"
              >
                <button
                  onClick={() => handlePlusCreate('classification')}
                  id="btn-create-classification-chat"
                  className="w-full text-left p-2 hover:bg-white/5 rounded-lg text-gray-200 transition-all flex flex-col gap-0.5 cursor-pointer"
                >
                  <span className="font-semibold text-white block">Classification Mode</span>
                  <span className="text-[10px] text-gray-400">Classify, Priority & Sentiment</span>
                </button>
                <button
                  onClick={() => handlePlusCreate('assistant')}
                  id="btn-create-assistant-chat"
                  className="w-full text-left p-2 hover:bg-white/5 rounded-lg text-indigo-300 transition-all flex flex-col gap-0.5 cursor-pointer"
                >
                  <span className="font-semibold block">AI Assistant Mode</span>
                  <span className="text-[10px] text-gray-400">General Q&A troubleshooting</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* CORE CORE NAVIGATION PAGES */}
        <div className="space-y-1">
          {/* Dashboard */}
          <button
            onClick={() => { onNavigate('dashboard'); setIsMobileOpen(false); }}
            id="nav-btn-dashboard"
            className={`w-full py-2 px-3 rounded-xl hover:bg-white/5 transition flex items-center gap-3 text-xs font-medium cursor-pointer ${
              currentPage === 'dashboard' ? 'bg-white/5 text-indigo-400 border border-white/10' : 'text-gray-300 hover:text-white'
            } ${isCollapsed ? 'justify-center' : 'justify-start'}`}
            title="Analysis Dashboard"
          >
            <BarChart3 className="w-4.5 h-4.5 shrink-0" />
            {!isCollapsed && <span>Dashboard</span>}
          </button>

          {/* Settings */}
          <button
            onClick={() => { onNavigate('settings'); setIsMobileOpen(false); }}
            id="nav-btn-settings"
            className={`w-full py-2 px-3 rounded-xl hover:bg-white/5 transition flex items-center gap-3 text-xs font-medium cursor-pointer ${
              currentPage === 'settings' ? 'bg-white/5 text-indigo-400 border border-white/10' : 'text-gray-300 hover:text-white'
            } ${isCollapsed ? 'justify-center' : 'justify-start'}`}
            title="System Settings"
          >
            <SettingsIcon className="w-4.5 h-4.5 shrink-0" />
            {!isCollapsed && <span>Settings</span>}
          </button>

          {/* Account */}
          <button
            onClick={() => { onNavigate('account'); setIsMobileOpen(false); }}
            id="nav-btn-account"
            className={`w-full py-2 px-3 rounded-xl hover:bg-white/5 transition flex items-center gap-3 text-xs font-medium cursor-pointer ${
              currentPage === 'account' ? 'bg-white/5 text-indigo-400 border border-white/10' : 'text-gray-300 hover:text-white'
            } ${isCollapsed ? 'justify-center' : 'justify-start'}`}
            title="SLA Employee Profile"
          >
            <UserIcon className="w-4.5 h-4.5 shrink-0" />
            {!isCollapsed && <span>LDAP Profile</span>}
          </button>
        </div>

        {/* SEARCH AND FILTERS SECTION */}
        {!isCollapsed && (
          <div className="space-y-2 pt-2 border-t border-[#1A1B1E]">
            {/* Search Input Box */}
            <div className="relative focus-within:border-indigo-500 rounded-lg">
              <span className="absolute inset-y-0 left-2.5 flex items-center text-gray-500">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                id="sidebar-search-chats"
                placeholder="Search ticket sessions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none placeholder-gray-600"
              />
            </div>

            {/* Trash soft delete View Toggle button */}
            <button
              onClick={() => setShowTrashBin(!showTrashBin)}
              id="btn-toggle-trash"
              className={`w-full border py-1.5 px-2.5 rounded-lg text-[10px] font-mono tracking-wider font-semibold uppercase flex items-center justify-between transition cursor-pointer ${
                showTrashBin 
                  ? 'bg-rose-950/30 border-rose-500/30 text-rose-300 hover:bg-rose-900/20' 
                  : 'bg-[#0A0A0B] border border-white/15 text-gray-400 hover:text-gray-200'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Trash2 className="w-3.5 h-3.5" />
                {showTrashBin ? 'Show Active' : 'Recycle Bin'}
              </span>
              <span className="px-1 py-0.2 bg-[#1C1D20] text-gray-400 rounded-md text-[9px] border border-white/5">
                {sessions.filter(s => showTrashBin ? s.isDeleted : !s.isDeleted).length}
              </span>
            </button>
          </div>
        )}

        {/* ACTIVE / TRASH CHATS HISTORY COLLECTION LIST */}
        {!isCollapsed && (
          <div className="space-y-2 pt-1 border-t border-[#1A1B1E]">
            <span className="text-[9px] uppercase tracking-wider font-mono font-bold text-gray-500 flex items-center gap-1">
              <History className="w-3.5 h-3.5" /> 
              {showTrashBin ? 'Soft-Deleted History' : 'Recent Ticketholders'}
            </span>
            <div className="space-y-1 max-h-[220px] overflow-y-auto pr-1.5 custom-scrollbar font-sans text-xs">
              {filteredSessions.length === 0 ? (
                <p className="text-[10px] text-gray-500 font-mono text-center py-4">No relative sessions.</p>
              ) : (
                filteredSessions.map((session) => (
                  <div
                    key={session.id}
                    className={`group w-full flex items-center justify-between p-2 rounded-xl transition ${
                      activeSessionId === session.id && currentPage === 'chat'
                        ? 'bg-white/5 border border-white/10 text-indigo-400' 
                        : 'hover:bg-white/5 text-gray-300 hover:text-white'
                    }`}
                  >
                    <button
                      onClick={() => handleSelectChatLink(session.id)}
                      className="flex items-center gap-2 text-left truncate flex-grow cursor-pointer"
                    >
                      <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${
                        session.mode === 'classification' ? 'text-indigo-400' : 'text-emerald-400'
                      }`} />
                      <span className="truncate pr-1 block font-medium">{session.title}</span>
                    </button>

                    {/* Quick Restore / Quick Erase actions inside left panel history list! */}
                    <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 md:gap-1.5">
                      {showTrashBin ? (
                        <button
                          onClick={() => onRestoreSession(session.id)}
                          className="text-emerald-400 hover:text-emerald-300 p-0.5 rounded cursor-pointer"
                          title="Restore Session"
                        >
                          <ArchiveRestore className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          onClick={() => onDeleteSession(session.id)}
                          className="text-rose-400 hover:text-rose-300 p-0.5 rounded cursor-pointer"
                          title="Erase Convo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

      </div>

      {/* Account Profile Footer (Fixed at base) */}
      <div className="p-3 border-t border-white/10 shrink-0 bg-[#111112] flex flex-col gap-2 font-sans">
        {currentUser && (
          <div 
            onClick={() => onNavigate('account')}
            className={`p-2 rounded-xl flex items-center gap-2.5 hover:bg-white/5 transition-colors cursor-pointer border ${
              currentPage === 'account' ? 'bg-white/5 border border-white/10' : 'border-transparent'
            }`}
          >
            {/* Initials or photo badge */}
            <div className="w-8 h-8 rounded-lg overflow-hidden bg-indigo-600 text-white font-bold text-xs flex items-center justify-center border border-white/10 shrink-0">
              {currentUser.profileImage ? (
                <img 
                  referrerPolicy="no-referrer"
                  src={currentUser.profileImage} 
                  alt={currentUser.name} 
                  className="w-full h-full object-cover" 
                />
              ) : (
                currentUser.name.split(' ').map(n => n[0]).join('')
              )}
            </div>
            
            {!isCollapsed && (
              <div className="flex-1 truncate">
                <span className="text-xs font-semibold text-white block truncate">{currentUser.name}</span>
                <span className="text-[9px] font-mono text-indigo-400 uppercase tracking-wider block font-bold">{currentUser.role}</span>
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );

  return (
    <>
      {/* Mobile AppBar Headliner (shows strictly when screen is small) */}
      <div className="md:hidden h-14 bg-[#111112] text-white border-b border-white/10 flex items-center justify-between px-4 shrink-0 z-30 relative select-none">
        <button
          onClick={() => setIsMobileOpen(true)}
          className="p-1 px-1.5 bg-[#0A0A0B] border border-white/10 rounded-lg cursor-pointer"
        >
          <Menu className="w-5 h-5 text-gray-200" />
        </button>
        
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-lg bg-indigo-600 flex items-center justify-center text-white border border-white/10">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-sans font-bold tracking-tight text-white block">SmartDesk</span>
        </div>

        {currentUser ? (
          <button 
            onClick={() => onNavigate('account')}
            className="w-7 h-7 rounded-lg overflow-hidden bg-indigo-600 text-white font-bold text-[10px] flex items-center justify-center border border-white/10 shrink-0"
          >
            {currentUser.profileImage ? (
              <img 
                referrerPolicy="no-referrer"
                src={currentUser.profileImage} 
                alt={currentUser.name} 
                className="w-full h-full object-cover" 
              />
            ) : (
              currentUser.name.split(' ').map(n => n[0]).join('')
            )}
          </button>
        ) : (
          <div className="w-7 h-7" />
        )}
      </div>

      {/* Desktop Sidebar drawer */}
      <div className={`hidden md:block transition-all duration-300 h-full shrink-0 ${isCollapsed ? 'w-16' : 'w-64'}`}>
        {sidebarContent}
      </div>

      {/* Mobile Sidebar overlay draws */}
      <AnimatePresence>
        {isMobileOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex">
            {/* Dark backdrops mask */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.7 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            
            {/* Sidebar Slide-in */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-64 h-full bg-[#111112] z-10"
            >
              {/* Close Button mobile inside Drawer */}
              <button
                onClick={() => setIsMobileOpen(false)}
                className="absolute right-3.5 top-3.5 p-1 bg-[#0A0A0B] border border-white/10 text-gray-400 hover:text-white rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
              {sidebarContent}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
