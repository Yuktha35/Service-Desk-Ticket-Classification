import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, AuditLog } from '../types';
import { 
  UserCheck, Shield, Key, History, Activity, Sparkles, LogOut, RefreshCw, 
  Layers, Lock, Camera, Upload, Check, Eye, EyeOff, Image as ImageIcon, AlertCircle 
} from 'lucide-react';

interface AccountProps {
  currentUser: User | null;
  onLogout: () => void;
  onUpdateUser: (updatedUser: User) => void;
}

const PRESET_AVATARS = [
  { name: "Sentry Amber", url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80" },
  { name: "Support Agent Tech", url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80" },
  { name: "Executive Rose", url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80" },
  { name: "SLA Sentinel", url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80" }
];

export default function Account({ currentUser, onLogout, onUpdateUser }: AccountProps) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Tab-state
  const [activeTab, setActiveTab] = useState<'profile' | 'audit'>('profile');

  // Input states
  const [profileName, setProfileName] = useState(currentUser?.name || '');
  const [profilePassword, setProfilePassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profileImage, setProfileImage] = useState(currentUser?.profileImage || '');
  
  // Status states
  const [isUpdating, setIsUpdating] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync profile fields if currentUser changes
  useEffect(() => {
    if (currentUser) {
      setProfileName(currentUser.name);
      setProfileImage(currentUser.profileImage || '');
    }
  }, [currentUser]);

  useEffect(() => {
    const fetchAuditLogs = async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/audit-logs');
        const data = await res.json();
        setLogs(data);
      } catch {
        console.error('Audit trace API error.');
      } finally {
        setLoading(false);
      }
    };
    fetchAuditLogs();
  }, []);

  if (!currentUser) return null;

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Uploaded asset must be an image format (PNG, JPG, SVG).");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg("File payload size exceeds internal 2MB threshold.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setProfileImage(reader.result as string);
      setErrorMsg('');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!profileName.trim()) {
      setErrorMsg("Username cannot be empty.");
      return;
    }

    if (profilePassword && profilePassword !== confirmPassword) {
      setErrorMsg("Confirmation password mismatch. Please re-enter.");
      return;
    }

    try {
      setIsUpdating(true);
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId: currentUser.id,
          name: profileName,
          password: profilePassword ? profilePassword : undefined,
          profileImage: profileImage || undefined
        })
      });

      const data = await res.json();
      if (data.success && data.user) {
        onUpdateUser(data.user);
        setSuccessMsg("Corporate Profile synced successfully in secure LDAP database.");
        setProfilePassword('');
        setConfirmPassword('');
        
        // Refresh audit logs dynamically
        const logsRes = await fetch('/api/audit-logs');
        const logsData = await logsRes.json();
        setLogs(logsData);
        
        setTimeout(() => setSuccessMsg(''), 5000);
      } else {
        setErrorMsg(data.message || "Failed to finalize profile modifications.");
      }
    } catch {
      setErrorMsg("Communications error with corporate database. Try again.");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0A0A0B] p-6 md:p-8 space-y-6 text-white custom-scrollbar">
      
      {/* Profile Header */}
      <div className="bg-white/5 border border-white/10 p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
        <div className="flex items-center gap-4">
          
          {/* Avatar representation - Initials fallback if empty */}
          {currentUser.profileImage ? (
            <img 
              referrerPolicy="no-referrer"
              src={currentUser.profileImage} 
              alt={currentUser.name} 
              className="w-16 h-16 rounded-2xl object-cover shadow-lg border border-white/10" 
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-indigo-600 text-white font-bold font-sans text-2xl flex items-center justify-center shadow-lg border border-white/10">
              {currentUser.name.split(' ').map(n => n[0]).join('')}
            </div>
          )}

          <div>
            <h2 className="text-xl font-semibold text-white font-sans">{currentUser.name}</h2>
            <p className="text-xs text-indigo-400 font-mono font-medium">{currentUser.email}</p>
            <span className="inline-block mt-2 text-[10px] uppercase font-mono tracking-wider font-semibold text-teal-400 px-2 py-0.5 bg-teal-500/10 border border-teal-500/20 rounded-md">
              SLA Grade Support: Enterprise Tier
            </span>
          </div>
        </div>

        {/* Info badges */}
        <div className="flex gap-4 items-center">
          <div className="text-center bg-[#0A0A0B]/40 border border-white/10 p-3 rounded-xl min-w-[102px]">
            <span className="text-[9px] uppercase tracking-wider font-mono text-gray-500 block">Category</span>
            <span className="text-white text-xs font-semibold">{currentUser.role}</span>
          </div>
          <div className="text-center bg-[#0A0A0B]/40 border border-white/10 p-3 rounded-xl min-w-[102px]">
            <span className="text-[9px] uppercase tracking-wider font-mono text-gray-500 block">Department</span>
            <span className="text-white text-xs font-semibold">{currentUser.department}</span>
          </div>
          <button
            onClick={onLogout}
            id="btn-profile-logout"
            className="p-3 bg-rose-950/20 hover:bg-rose-900/30 text-rose-400 hover:text-white border border-rose-900/30 rounded-xl transition duration-200 cursor-pointer flex items-center justify-center gap-1.5"
            title="Log out session"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-xs font-semibold font-sans hidden md:inline">Log Out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
        
        {/* Left Side: System Details index */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white/5 border border-white/10 p-5 rounded-2xl space-y-4 shadow-sm">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-400" /> Account Details & Privileges
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Review security access indices linked with active LDAP employee profiles and role-based permissions systems.
            </p>

            <div className="space-y-3 pt-2 text-xs font-sans">
              <div className="p-3 bg-[#0A0A0B]/40 rounded-xl border border-white/10 flex justify-between">
                <span className="text-gray-400">Account ID:</span>
                <span className="font-mono text-gray-300 font-semibold">{currentUser.id}</span>
              </div>
              <div className="p-3 bg-[#0A0A0B]/40 rounded-xl border border-white/10 flex justify-between">
                <span className="text-gray-400">Onboarding Date:</span>
                <span className="text-gray-300 font-medium">{new Date(currentUser.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="p-3 bg-[#0A0A0B]/40 rounded-xl border border-white/10 flex justify-between">
                <span className="text-gray-400">RBAC Clearance:</span>
                <span className="text-indigo-400 font-bold uppercase tracking-wider text-[10px] font-mono">
                  {currentUser.role === 'Administrator' ? 'L3 Core Authority' : currentUser.role === 'Agent' ? 'L2 Desk Agent' : 'L1 Base User'}
                </span>
              </div>
            </div>
          </div>

          {/* Machine Learning Status */}
          <div className="bg-white/5 border border-white/10 p-5 rounded-2xl relative overflow-hidden shadow-sm">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl" />
            <div className="z-10 relative space-y-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 font-sans">
                <Sparkles className="w-4.5 h-4.5 text-indigo-400 animate-pulse" /> Neural Network Node
              </h3>
              <p className="text-xs text-gray-400 font-sans leading-relaxed">
                Smart Service Desk AI utilizes hybrid classification models that process local TF-IDF matrices alongside cloud LLM grounding rules.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2 text-center text-xs font-mono">
                <div className="bg-[#0A0A0B]/40 p-2 rounded-lg border border-white/10">
                  <span className="text-[9px] text-gray-500 block">Accuracy</span>
                  <span className="text-emerald-400 font-bold block mt-0.5">96.4%</span>
                </div>
                <div className="bg-[#0A0A0B]/40 p-2 rounded-lg border border-white/10">
                  <span className="text-[9px] text-gray-500 block">SLA Response</span>
                  <span className="text-indigo-400 font-bold block mt-0.5">Under 1.2s</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Tabbed Settings Form vs Audit trace logs stream */}
        <div className="lg:col-span-8 bg-white/5 border border-white/10 p-5 rounded-2xl flex flex-col justify-between shadow-sm min-h-[460px]">
          
          <div>
            {/* Header Tabs Selector */}
            <div className="flex border-b border-white/10 mb-4 select-none">
              <button 
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`pb-3 pr-5 font-semibold text-xs tracking-wider uppercase font-sans cursor-pointer transition-all ${
                  activeTab === 'profile' 
                    ? 'text-indigo-400 border-b-2 border-indigo-500' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Change Profile Details
              </button>
              <button 
                type="button"
                onClick={() => setActiveTab('audit')}
                className={`pb-3 px-5 font-semibold text-xs tracking-wider uppercase font-sans cursor-pointer transition-all ${
                  activeTab === 'audit' 
                    ? 'text-indigo-400 border-b-2 border-indigo-500' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Immutable Action Trace ({logs.length})
              </button>
            </div>
          </div>

          <div className="flex-1">
            <AnimatePresence mode="wait">
              
              {activeTab === 'profile' ? (
                <motion.div
                  key="profile-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-4"
                >
                  <form onSubmit={handleSaveProfile} className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    
                    {/* LEFT COLUMN: Profile Pictures Asset upload */}
                    <div className="md:col-span-5 flex flex-col items-center justify-center p-3 border border-white/5 bg-[#0A0A0B]/30 rounded-xl space-y-4">
                      
                      <div className="text-center">
                        <span className="text-[10px] uppercase tracking-wide font-semibold text-gray-400 block mb-2 font-mono">
                          Avatar Profile Photo
                        </span>
                        
                        {/* Drag and drop active layout zone */}
                        <div 
                          onDragEnter={handleDrag}
                          onDragOver={handleDrag}
                          onDragLeave={handleDrag}
                          onDrop={handleDrop}
                          onClick={() => fileInputRef.current?.click()}
                          className={`relative w-28 h-28 rounded-2xl flex flex-col items-center justify-center border-2 border-dashed cursor-pointer transition-all overflow-hidden group ${
                            dragActive 
                              ? 'border-indigo-500 bg-indigo-500/10' 
                              : 'border-white/10 hover:border-indigo-500/50 hover:bg-white/5'
                          }`}
                        >
                          {profileImage ? (
                            <>
                              <img 
                                referrerPolicy="no-referrer"
                                src={profileImage} 
                                alt="Pre-render upload avatar" 
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-all text-white text-[10px] font-sans">
                                <Camera className="w-5 h-5 text-indigo-400 mb-1" />
                                <span>Change Custom</span>
                              </div>
                            </>
                          ) : (
                            <div className="text-center p-3 text-gray-500">
                              <Camera className="w-6 h-6 mx-auto text-gray-400 mb-1 animate-pulse" />
                              <span className="text-[9px] font-mono leading-tight block">Drag-Drop Image Here</span>
                            </div>
                          )}
                        </div>

                        {/* Hidden native input */}
                        <input 
                          type="file" 
                          ref={fileInputRef} 
                          onChange={handleFileChange} 
                          accept="image/*" 
                          className="hidden" 
                        />
                        
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="mt-2.5 inline-flex items-center gap-1.5 text-[10px] bg-white/5 hover:bg-white/10 text-gray-300 font-mono py-1 px-2 border border-white/10 rounded-md cursor-pointer transition-colors"
                        >
                          <Upload className="w-3 h-3" /> Select File
                        </button>
                      </div>

                      {/* QUICK PRESET AVATARS PICKER */}
                      <div className="w-full pt-1.5 border-t border-white/5">
                        <span className="text-[9px] uppercase tracking-wider font-semibold text-gray-500 block mb-1.5 font-mono text-center">
                          Choose Preset Avatar
                        </span>
                        <div className="flex items-center justify-center gap-2">
                          {PRESET_AVATARS.map((preset, idx) => (
                            <button
                              key={idx}
                              type="button"
                              title={preset.name}
                              onClick={() => {
                                setProfileImage(preset.url);
                                setErrorMsg('');
                              }}
                              className={`w-9 h-9 rounded-xl overflow-hidden border transition-all cursor-pointer ${
                                profileImage === preset.url 
                                  ? 'border-indigo-500 scale-110 ring-1 ring-indigo-500/30' 
                                  : 'border-white/15 hover:border-gray-400 hover:scale-105'
                              }`}
                            >
                              <img 
                                referrerPolicy="no-referrer"
                                src={preset.url} 
                                alt={preset.name} 
                                className="w-full h-full object-cover" 
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                    </div>

                    {/* RIGHT COLUMN: Account settings input options */}
                    <div className="md:col-span-7 space-y-4">
                      
                      {/* Name Username Input */}
                      <div>
                        <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 font-semibold block mb-1">
                          Display Name (Username)
                        </label>
                        <div className="relative">
                          <input 
                            type="text" 
                            required
                            value={profileName}
                            onChange={(e) => setProfileName(e.target.value)}
                            placeholder=" Sarah Jenkins"
                            className="w-full bg-[#111112] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 transition-colors"
                          />
                        </div>
                      </div>

                      {/* Change Password Input */}
                      <div>
                        <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 font-semibold block mb-1">
                          Assign New Security Password
                        </label>
                        <div className="relative">
                          <input 
                            type={showPassword ? "text" : "password"} 
                            value={profilePassword}
                            onChange={(e) => setProfilePassword(e.target.value)}
                            placeholder="Leave empty to remain unchanged"
                            className="w-full bg-[#111112] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 transition-colors"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3.5 top-2.5 text-gray-500 hover:text-white transition-colors cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        <p className="text-[9px] text-gray-500 font-sans mt-1">
                          Minimum 6 letters suggested. Cryptographic LDAP encryption applies.
                        </p>
                      </div>

                      {/* Confirm Password Input */}
                      {profilePassword.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="pt-1.5"
                        >
                          <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 font-semibold block mb-1">
                            Confirm New Password
                          </label>
                          <input 
                            type={showPassword ? "text" : "password"} 
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter password for clearance"
                            className="w-full bg-[#111112] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 transition-colors"
                          />
                        </motion.div>
                      )}

                      {/* Status logs feedback block */}
                      {errorMsg && (
                        <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl flex items-start gap-2 animate-fade-in">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{errorMsg}</span>
                        </div>
                      )}

                      {successMsg && (
                        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl flex items-start gap-2 animate-fade-in">
                          <Check className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{successMsg}</span>
                        </div>
                      )}

                      {/* Primary Actions Button */}
                      <div className="pt-2 flex justify-end">
                        <button
                          type="submit"
                          disabled={isUpdating}
                          className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:cursor-not-allowed text-white font-semibold text-xs py-2.5 px-6 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition shadow-md shrink-0 w-full md:w-auto"
                        >
                          {isUpdating ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin" />
                              <span>Updating Profile...</span>
                            </>
                          ) : (
                            <>
                              <Check className="w-4 h-4" />
                              <span>Save Profile Changes</span>
                            </>
                          )}
                        </button>
                      </div>

                    </div>

                  </form>
                </motion.div>
              ) : (
                <motion.div
                  key="audit-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                  className="flex flex-col h-full justify-between"
                >
                  <div className="overflow-y-auto max-h-[380px] pr-1.5 custom-scrollbar space-y-3 pt-1">
                    {loading ? (
                      <div className="flex justify-center py-12">
                        <RefreshCw className="w-6 h-6 animate-spin text-gray-500" />
                      </div>
                    ) : logs.length === 0 ? (
                      <p className="text-xs text-gray-500 font-mono py-12 text-center">No trace stream entries.</p>
                    ) : (
                      logs.map((log) => (
                        <div key={log.id} className="p-3.5 bg-[#0A0A0B]/40 border border-white/10 rounded-xl space-y-1 hover:border-white/20 transition-all font-sans">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-white flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full shrink-0" />
                              {log.action}
                            </span>
                            <span className="font-mono text-[10px] text-gray-500">
                              {new Date(log.timestamp).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-xs text-gray-300 leading-relaxed">{log.details}</p>
                          <div className="flex justify-between items-center text-[9px] text-gray-500 pt-1 font-mono uppercase tracking-wide">
                            <span>Active node: {log.userName}</span>
                            <span>ID: {log.id}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}

            </AnimatePresence>
          </div>

        </div>

      </div>
    </div>
  );
}
