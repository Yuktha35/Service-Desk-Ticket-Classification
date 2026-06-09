import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import Login from './components/Login';
import HistorySidebar from './components/HistorySidebar';
import Dashboard from './components/Dashboard';
import ChatWorkspace from './components/ChatWorkspace';
import Settings from './components/Settings';
import Account from './components/Account';
import { User, ChatSession, Attachment } from './types';

export default function App() {
  // Auth Session state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);

  // App Navigation and Collections state
  const [currentPage, setCurrentPage] = useState<'chat' | 'dashboard' | 'settings' | 'account'>('dashboard');
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isWaitingMsg, setIsWaitingMsg] = useState(false);

  // Restore authenticated session keys from localStorage
  useEffect(() => {
    const cachedUser = localStorage.getItem('smart_desk_user');
    const cachedToken = localStorage.getItem('smart_desk_token');
    
    if (cachedUser && cachedToken) {
      try {
        setCurrentUser(JSON.parse(cachedUser));
        setToken(cachedToken);
      } catch {
        localStorage.removeItem('smart_desk_user');
        localStorage.removeItem('smart_desk_token');
      }
    }
    setLoadingSession(false);
  }, []);

  // Fetch active conversations list
  const fetchSessions = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/chats', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      setSessions(data);
      if (data.length > 0 && !activeSessionId) {
        setActiveSessionId(data[0].id);
      }
    } catch (err) {
      console.error('Error fetching chat histories', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchSessions();
    }
  }, [token]);

  // Synchronize client-side document theme styles
  const handleThemeChange = (theme: 'light' | 'dark' | 'system') => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');

    if (theme === 'system') {
      const isSystemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.add(isSystemDark ? 'dark' : 'light');
    } else {
      root.classList.add(theme);
    }
  };

  // Sync default stylesheet theme on mount
  useEffect(() => {
    const loadDefaultThemeSync = async () => {
      try {
        const res = await fetch('/api/settings');
        const settings = await res.json();
        handleThemeChange(settings.theme || 'system');
      } catch {
        handleThemeChange('system');
      }
    };
    loadDefaultThemeSync();
  }, []);

  const handleLoginSuccess = (user: User, userToken: string) => {
    setCurrentUser(user);
    setToken(userToken);
    
    // Save locally to support Remember Me session locks
    localStorage.setItem('smart_desk_user', JSON.stringify(user));
    localStorage.setItem('smart_desk_token', userToken);
    
    setCurrentPage('dashboard');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setToken(null);
    localStorage.removeItem('smart_desk_user');
    localStorage.removeItem('smart_desk_token');
  };

  const handleUpdateUser = (updatedUser: User) => {
    setCurrentUser(updatedUser);
    localStorage.setItem('smart_desk_user', JSON.stringify(updatedUser));
  };

  // CREATE FRESH CHAT SESSION
  const handleCreateSession = async (mode: 'classification' | 'assistant') => {
    if (!token) return;
    try {
      setIsWaitingMsg(true);
      const res = await fetch('/api/chats', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ mode })
      });
      const newSession = await res.json();
      setSessions(prev => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
      setCurrentPage('chat');
    } catch (err) {
      console.error('Error establishing session', err);
    } finally {
      setIsWaitingMsg(false);
    }
  };

  // USER ACTION: SUBMIT INCOMING MESSAGE
  const handleUserMessageSubmission = async (content: string, attachments: Attachment[]) => {
    if (!token || !activeSessionId) return;
    
    try {
      setIsWaitingMsg(true);
      
      // Render optimistic local user update to trigger chat updates instantly
      setSessions(prev => prev.map(s => {
        if (s.id === activeSessionId) {
          const optUserMsg = {
            id: `m-optimistic-${Date.now()}`,
            role: 'user' as const,
            content,
            createdAt: new Date().toISOString(),
            attachments
          };
          return { ...s, messages: [...s.messages, optUserMsg] };
        }
        return s;
      }));

      const res = await fetch(`/api/chats/${activeSessionId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ content, attachments })
      });
      const data = await res.json();
      
      if (data.chat) {
        // Sync response state with server
        setSessions(prev => prev.map(s => s.id === activeSessionId ? data.chat : s));
      }
    } catch (err) {
      console.error('Message submission error', err);
    } finally {
      setIsWaitingMsg(false);
    }
  };

  // CHAT SOFT DELETE ACTIONS
  const handleDeleteSession = async (id: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/chats/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        // Soft delete locally
        setSessions(prev => prev.map(s => s.id === id ? { ...s, isDeleted: true } : s));
        if (activeSessionId === id) {
          setActiveSessionId(null);
        }
      }
    } catch (err) {
      console.error('Error soft deleting chat session', err);
    }
  };

  // RECYCLE BIN RESTORE ACTIONS
  const handleRestoreSession = async (id: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/chats/${id}/restore`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setSessions(prev => prev.map(s => s.id === id ? { ...s, isDeleted: false } : s));
        setActiveSessionId(id);
        setCurrentPage('chat');
      }
    } catch (err) {
      console.error('Error restoring session log', err);
    }
  };

  // Find active chat object details
  const activeSessionItem = sessions.find(s => s.id === activeSessionId) || null;

  if (loadingSession) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] flex items-center justify-center text-white font-mono text-xs">
        <div className="text-center font-sans">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-indigo-400 mb-3" />
          <p className="text-gray-400">Securing workspace LDAP session tokens...</p>
        </div>
      </div>
    );
  }

  // LOGIN PAGE GATEWAY
  if (!currentUser || !token) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="h-screen w-screen flex flex-col md:flex-row bg-[#0A0A0B] text-white overflow-hidden font-sans">
      
      {/* 1. COLLAPSIBLE RESPONSIVE NAVIGATION SIDEBAR */}
      <HistorySidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={setActiveSessionId}
        onNewSession={handleCreateSession}
        onDeleteSession={handleDeleteSession}
        onRestoreSession={handleRestoreSession}
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* 2. DISPATCH ROUTING VIEWPORT PANELS */}
      <main id="workspace-viewport" className="flex-1 h-full min-w-0 flex flex-col overflow-hidden relative">
        {currentPage === 'dashboard' && (
          <Dashboard 
            onRefreshTrigger={fetchSessions} 
            currentUser={currentUser} 
            onUpdateUser={handleUpdateUser} 
          />
        )}
        
        {currentPage === 'settings' && (
          <Settings onThemeChange={handleThemeChange} />
        )}
        
        {currentPage === 'account' && (
          <Account currentUser={currentUser} onLogout={handleLogout} onUpdateUser={handleUpdateUser} />
        )}
        
        {currentPage === 'chat' && (
          <ChatWorkspace
            activeSession={activeSessionItem}
            onSendMessage={handleUserMessageSubmission}
            onDeleteSession={handleDeleteSession}
            isLoading={isWaitingMsg}
            onNewSession={handleCreateSession}
            currentUser={currentUser}
          />
        )}
      </main>

    </div>
  );
}
