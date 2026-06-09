import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Shield, Sparkles, Sliders, Bell, Eye, EyeOff, Save, RefreshCw, Key, ToggleLeft, ToggleRight, Check } from 'lucide-react';
import { AppSettings } from '../types';

interface SettingsProps {
  onThemeChange: (theme: 'light' | 'dark' | 'system') => void;
}

export default function Settings({ onThemeChange }: SettingsProps) {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Password fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/settings');
        const data = await res.json();
        setSettings(data);
      } catch {
        console.error('Error fetching system configurations.');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSaveSettings = async (updatedSettings: AppSettings) => {
    try {
      setSaving(true);
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSettings)
      });
      const data = await res.json();
      if (data.success) {
        setSettings(data.settings);
        onThemeChange(data.settings.theme);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2000);
      }
    } catch {
      alert('Error updating server settings.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword !== confirmPassword) {
      setPasswordError("Confirm password entries do not match.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      return;
    }

    try {
      setSaving(true);
      // Retrieve target email address from session or prompt email
      const emailPrompt = prompt("Confirm your registered corporate email to authorize security password writeups:");
      if (!emailPrompt) {
        setSaving(false);
        return;
      }

      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailPrompt, password: newPassword })
      });
      const data = await res.json();
      if (data.success) {
        setPasswordSuccess("Secure account password updated successfully!");
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setPasswordError(data.message);
      }
    } catch {
      setPasswordError("Authentication authority timeout.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#0A0A0B] text-white min-h-[500px]">
        <div className="text-center font-mono text-xs text-gray-400">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-3 text-indigo-400" />
          Loading system registries...
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-[#0A0A0B] p-6 md:p-8 space-y-6 text-white custom-scrollbar">
      {/* Title */}
      <div className="bg-white/5 p-4 border border-white/10 rounded-xl mb-6">
        <h2 className="text-2xl font-semibold font-sans mb-1 text-white">Corporate Core Settings</h2>
        <p className="text-xs text-gray-400">Manage user interface parameters, neural classifiers, alerts, and authenticators</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-12">
        {/* Left Side: General + AI Options */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* GENERAL THEME CARD */}
          <div className="bg-white/5 border border-white/10 p-5 rounded-2xl space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-400" /> Interface Theme Settings
            </h3>
            <p className="text-xs text-gray-400">Configure visual themes representing the corporate Smart Desk dashboard</p>

            <div className="grid grid-cols-3 gap-3 pt-2 font-sans">
              {(['light', 'dark', 'system'] as const).map((t) => (
                <button
                  key={t}
                  id={`theme-btn-${t}`}
                  onClick={() => handleSaveSettings({ ...settings, theme: t })}
                  className={`py-3 px-2 border rounded-xl font-medium text-xs text-center transition-all cursor-pointer ${
                    settings.theme === t 
                      ? 'bg-indigo-600/10 border-indigo-500 text-indigo-400' 
                      : 'bg-[#0A0A0B] border-white/10 hover:border-white/20 text-gray-300'
                  }`}
                >
                  <span className="capitalize block">{t} Theme</span>
                </button>
              ))}
            </div>
          </div>

          {/* AI NEURAL MODEL PARAMETERS */}
          <div className="bg-white/5 border border-white/10 p-5 rounded-2xl space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" /> Neural Classifier Parameters
            </h3>
            <p className="text-xs text-gray-400">Tune operational scopes of deep-learning classification routines</p>

            <div className="space-y-4 pt-2">
              {/* Select Model */}
              <div>
                <label className="text-xs text-gray-400 block mb-1">Target Analysis model</label>
                <select
                  value={settings.aiModel}
                  onChange={(e) => handleSaveSettings({ ...settings, aiModel: e.target.value })}
                  className="w-full bg-[#0A0A0B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="gemini-3.5-flash">Gemini 3.5 Flash Model (Default Superfast)</option>
                  <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro (Heavy Complex Reasoning)</option>
                  <option value="smart-desk-tfidf-v2.1">SmartDesk TF-IDF Vectorizer v2.1 (Offline Local Classifier)</option>
                </select>
              </div>

              {/* Sliders Confidence Threshold */}
              <div>
                <div className="flex justify-between items-center text-xs mb-1">
                  <span className="text-gray-400">Confidence Match Threshold</span>
                  <span className="font-mono text-indigo-400 font-bold">{settings.confidenceThreshold}%</span>
                </div>
                <input
                  type="range"
                  min="40"
                  max="95"
                  value={settings.confidenceThreshold}
                  onChange={(e) => handleSaveSettings({ ...settings, confidenceThreshold: Number(e.target.value) })}
                  className="w-full accent-indigo-500 bg-white/10 h-1 rounded"
                />
                <span className="text-[10px] text-gray-500">Tickets falling below this score require manual agent intervention.</span>
              </div>

              {/* Choice lists response length */}
              <div>
                <label className="text-xs text-gray-400 block mb-1.5 font-sans">GPT AI Assistant Explanation Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['short', 'detailed', 'comprehensive'] as const).map(len => (
                    <button
                      key={len}
                      onClick={() => handleSaveSettings({ ...settings, responseLength: len })}
                      className={`py-2 border text-[10px] font-mono tracking-wider uppercase rounded-lg text-center transition cursor-pointer ${
                        settings.responseLength === len 
                          ? 'bg-indigo-950/40 border-indigo-500/50 text-indigo-300 font-semibold' 
                          : 'bg-[#0A0A0B] border-white/10 text-gray-400 hover:text-white'
                      }`}
                    >
                      {len}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Security + Alerts */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* ALERT NOTIFICATIONS */}
          <div className="bg-white/5 border border-white/10 p-5 rounded-2xl space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-indigo-400" /> Communication Indicators
            </h3>
            <p className="text-xs text-gray-400">Toggle alerting channels for incident ticketing actions</p>

            <div className="space-y-3 pt-2 font-sans text-xs">
              {/* Email alerting */}
              <div className="flex justify-between items-center p-2.5 bg-[#0A0A0B]/40 rounded-xl border border-white/10">
                <div>
                  <span className="text-gray-200 block font-medium">Corporate Email Alerts</span>
                  <span className="text-[10px] text-gray-500">Alert employee inbox of category change events</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSaveSettings({
                    ...settings,
                    notifications: { ...settings.notifications, email: !settings.notifications.email }
                  })}
                  className="text-indigo-400 cursor-pointer"
                >
                  {settings.notifications.email ? (
                    <ToggleRight className="w-10 h-10 text-indigo-500" />
                  ) : (
                    <ToggleLeft className="w-10 h-10 text-gray-600" />
                  )}
                </button>
              </div>

              {/* Push metrics alerts */}
              <div className="flex justify-between items-center p-2.5 bg-[#0A0A0B]/40 rounded-xl border border-white/10">
                <div>
                  <span className="text-gray-200 block font-medium">Global Push Alerts</span>
                  <span className="text-[10px] text-gray-500">Deploy browser flash warnings for SLA breaches</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSaveSettings({
                    ...settings,
                    notifications: { ...settings.notifications, push: !settings.notifications.push }
                  })}
                  className="text-indigo-400 cursor-pointer"
                >
                  {settings.notifications.push ? (
                    <ToggleRight className="w-10 h-10 text-indigo-500" />
                  ) : (
                    <ToggleLeft className="w-10 h-10 text-gray-600" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* TWO FACTOR AUTH & PASSWORD */}
          <div className="bg-white/5 border border-white/10 p-5 rounded-2xl space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-indigo-400" /> Security Credentials Portal
            </h3>
            
            {passwordError && (
              <p className="p-2 border border-red-500/20 bg-red-950/40 rounded-lg text-xs text-red-300 font-medium">
                {passwordError}
              </p>
            )}
            {passwordSuccess && (
              <p className="p-2 border border-emerald-500/20 bg-emerald-950/40 rounded-lg text-xs text-emerald-300 font-medium flex items-center gap-1">
                <Check className="w-4.5 h-4.5" /> {passwordSuccess}
              </p>
            )}

            <form onSubmit={handlePasswordUpdate} className="space-y-3.5 pt-2">
              {/* Current */}
              <div>
                <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-0.5">Current Account Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              {/* New */}
              <div>
                <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-0.5">Fresh Password Code</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              {/* Confirm */}
              <div>
                <label className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block mb-0.5">Confirm Fresh Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              {/* Two factor toggle choice */}
              <div className="p-2 bg-[#0A0A0B]/40 rounded-lg border border-white/10 flex justify-between items-center">
                <div>
                  <span className="text-xs text-gray-300 block font-medium font-sans">Two-Factor Authentication (2FA)</span>
                  <span className="text-[10px] text-gray-500">Lock OKTA login parameters behind OTP keys</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSaveSettings({
                    ...settings,
                    security: { ...settings.security, twoFactor: !settings.security.twoFactor }
                  })}
                  className="text-indigo-400 cursor-pointer"
                >
                  {settings.security.twoFactor ? (
                    <ToggleRight className="w-10 h-10 text-indigo-500" />
                  ) : (
                    <ToggleLeft className="w-10 h-10 text-gray-600" />
                  )}
                </button>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 py-2 rounded-xl text-xs font-semibold tracking-wide hover:scale-101 transition flex items-center justify-center gap-1.5 cursor-pointer shadow text-white"
              >
                {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Key className="w-3.5 h-3.5" />}
                Change Password Keys
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
