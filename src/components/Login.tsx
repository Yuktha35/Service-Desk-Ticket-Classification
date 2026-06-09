import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, User as UserIcon, Building2, Eye, EyeOff, ShieldCheck, RefreshCw, KeyRound } from 'lucide-react';
import { User, UserRole } from '../types';

interface LoginProps {
  onLoginSuccess: (user: User, token: string) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  
  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('Marketing');
  const [role, setRole] = useState<UserRole>('End User');
  const [rememberMe, setRememberMe] = useState(true);
  
  // UI States
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Quick Login helpers for evaluation
  const handleQuickLogin = async (presetEmail: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: presetEmail, password: 'password123' })
      });
      const data = await response.json();
      if (data.success) {
        onLoginSuccess(data.user, data.token);
      } else {
        setError(data.message || 'Authentication failed');
      }
    } catch {
      setError('Connection to auth service lost.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all general credentials fields.');
      return;
    }
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      if (isForgotPassword) {
        // Reset password API
        const response = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await response.json();
        if (data.success) {
          setSuccessMsg('Corporate password updated successfully! Please login.');
          setIsForgotPassword(false);
          setPassword('');
        } else {
          setError(data.message);
        }
      } else if (isSignUp) {
        // Sign up API
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, name, department, role })
        });
        const data = await response.json();
        if (data.success) {
          onLoginSuccess(data.user, data.token);
        } else {
          setError(data.message);
        }
      } else {
        // Login API
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await response.json();
        if (data.success) {
          onLoginSuccess(data.user, data.token);
        } else {
          setError(data.message);
        }
      }
    } catch {
      setError('Network request timeout. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="login-portal" className="min-h-screen flex items-center justify-center bg-[#0A0A0B] text-white relative overflow-hidden font-sans px-4">
      {/* Dynamic Glowing Grid Background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.08),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(88,28,135,0.05),transparent_70%)]" />
      <div className="absolute w-[500px] h-[500px] -top-60 -left-60 bg-indigo-600/5 rounded-full blur-3xl" />
      <div className="absolute w-[500px] h-[500px] -bottom-60 -right-60 bg-purple-600/5 rounded-full blur-3xl" />

      {/* Main card box container */}
      <div className="w-full max-w-xl z-10 grid grid-cols-1 md:grid-cols-1 gap-6">
        <motion.div
          id="login-card"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="backdrop-blur-xl bg-[#111112]/95 border border-white/10 rounded-2xl shadow-2xl p-8 flex flex-col justify-between"
        >
          {/* Service Desk branding */}
          <div className="text-center mb-6">
            <motion.div 
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              className="inline-flex items-center justify-center p-3.5 bg-indigo-600/10 text-indigo-400 border border-white/10 rounded-2xl mb-3"
            >
              <ShieldCheck className="w-9 h-9 text-indigo-400" />
            </motion.div>
            <h1 className="text-3xl font-sans font-semibold tracking-tight text-white mb-1.5">
              Smart Service Desk <span className="text-indigo-400 font-mono text-xl">AI</span>
            </h1>
            <p className="text-sm font-sans text-gray-400">
              {isForgotPassword 
                ? 'Assign alternative credentials authentication passwords' 
                : isSignUp 
                  ? 'Onboard secure system account keys to work desk' 
                  : 'Automated ML Service Ticket Classification'}
            </p>
          </div>

          {/* Quick Preset Accounts selector for faster testing */}
          {!isForgotPassword && !isSignUp && (
            <div className="mb-6 bg-white/5 border border-white/10 rounded-xl p-4">
              <span className="text-xs font-mono font-medium text-indigo-400 block mb-2 uppercase tracking-wide">
                ⚡ Quick Employee Login Panel:
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  id="btn-quick-admin"
                  onClick={() => handleQuickLogin('admin@company.com')}
                  className="bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 rounded-lg text-xs font-medium text-indigo-200 transition-all text-center flex flex-col items-center justify-center gap-1 cursor-pointer"
                >
                  <span className="font-semibold block text-white">Sarah (Admin)</span>
                  <span className="text-[10px] text-indigo-400 font-mono">Infrastructure</span>
                </button>
                <button
                  type="button"
                  id="btn-quick-agent"
                  onClick={() => handleQuickLogin('agent@company.com')}
                  className="bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 rounded-lg text-xs font-medium text-teal-200 transition-all text-center flex flex-col items-center justify-center gap-1 cursor-pointer"
                >
                  <span className="font-semibold block text-white">David (Agent)</span>
                  <span className="text-[10px] text-teal-400 font-mono">Support Desk</span>
                </button>
                <button
                  type="button"
                  id="btn-quick-user"
                  onClick={() => handleQuickLogin('user@company.com')}
                  className="bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 rounded-lg text-xs font-medium text-purple-200 transition-all text-center flex flex-col items-center justify-center gap-1 cursor-pointer"
                >
                  <span className="font-semibold block text-white">Alex (User)</span>
                  <span className="text-[10px] text-purple-400 font-mono">End User</span>
                </button>
              </div>
            </div>
          )}

          {/* Error and Success alerts */}
          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-4 p-3 bg-red-950/40 border border-red-500/30 rounded-xl text-xs text-red-200 flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                {error}
              </motion.div>
            )}
            {successMsg && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-4 p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-xs text-emerald-200 flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                {successMsg}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Interactive Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-mono font-medium text-gray-400 block mb-1">Corporate Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-3 flex items-center text-gray-500">
                  <Mail className="w-4.5 h-4.5" />
                </span>
                <input
                  type="email"
                  id="login-email"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#0A0A0B] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-sans transition-all"
                />
              </div>
            </div>

            {/* Render extra details if Register Mode */}
            {isSignUp && !isForgotPassword && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="space-y-4 pt-1"
              >
                <div>
                  <label className="text-xs font-mono font-medium text-gray-400 block mb-1">Full Employee Name</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-3 flex items-center text-gray-500">
                      <UserIcon className="w-4.5 h-4.5" />
                    </span>
                    <input
                      type="text"
                      required={isSignUp}
                      placeholder="Alex Rover"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 font-sans transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-mono font-medium text-gray-400 block mb-1">Department</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-3 flex items-center text-gray-500">
                        <Building2 className="w-4.5 h-4.5" />
                      </span>
                      <select
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="w-full bg-[#0A0A0B] border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 font-sans transition-all appearance-none"
                      >
                        <option value="IT Infrastructure">IT Infrastructure</option>
                        <option value="End User Support">End User Support</option>
                        <option value="DevOps Team">DevOps Team</option>
                        <option value="Marketing">Marketing</option>
                        <option value="HR & Operations">HR & Operations</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-mono font-medium text-gray-400 block mb-1">System Role</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-3 flex items-center text-gray-500">
                        <KeyRound className="w-4.5 h-4.5" />
                      </span>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full bg-[#0A0A0B] border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 font-sans transition-all appearance-none"
                      >
                        <option value="End User">End User (Staff)</option>
                        <option value="Agent">IT Support Agent</option>
                        <option value="Administrator">Administrator</option>
                      </select>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-mono font-medium text-gray-400">
                  {isForgotPassword ? 'New Credentials Security Code' : 'Password Code'}
                </label>
                {!isSignUp && !isForgotPassword && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(true);
                      setError(null);
                      setSuccessMsg(null);
                    }}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-sans transition-colors cursor-pointer"
                  >
                    Forgot Password Code?
                  </button>
                )}
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-3 flex items-center text-gray-500">
                  <Lock className="w-4.5 h-4.5" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="login-password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#0A0A0B] border border-white/10 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-sans transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-3 flex items-center text-gray-500 hover:text-gray-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
            </div>

            {/* Remember me toggle */}
            {!isForgotPassword && !isSignUp && (
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="remember-me"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded bg-[#0A0A0B] border-white/10 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-gray-950 w-4 h-4 cursor-pointer"
                />
                <label htmlFor="remember-me" className="text-xs text-gray-400 ml-2 font-sans select-none cursor-pointer">
                  Remember my active session keys on this local node
                </label>
              </div>
            )}

            <button
              type="submit"
              id="btn-auth-submit"
              disabled={loading}
              className="w-full mt-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-sans font-medium text-sm py-2.5 px-4 rounded-xl shadow-lg shadow-indigo-600/10 hover:shadow-indigo-500/20 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <RefreshCw className="w-4.5 h-4.5 animate-spin" />
              ) : isForgotPassword ? (
                'Save Fresh Account Password'
              ) : isSignUp ? (
                'Onboard Active Employee Profile'
              ) : (
                'Verify & Classify Tickets'
              )}
            </button>
          </form>

          {/* Action swapper */}
          <div className="mt-6 text-center text-xs text-gray-400 font-sans">
            {isForgotPassword ? (
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(false);
                  setError(null);
                  setSuccessMsg(null);
                }}
                className="text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
              >
                Return to Login Core Profile
              </button>
            ) : isSignUp ? (
              <span>
                Already registered in index registers?{' '}
                <button
                  type="button"
                  id="btn-goto-login"
                  onClick={() => {
                    setIsSignUp(false);
                    setError(null);
                  }}
                  className="text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
                >
                  Verify Private Profile
                </button>
              </span>
            ) : (
              <span>
                First-time employee onboarding?{' '}
                <button
                  type="button"
                  id="btn-goto-signup"
                  onClick={() => {
                    setIsSignUp(true);
                    setError(null);
                  }}
                  className="text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
                >
                  Create Secure Credentials
                </button>
              </span>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
