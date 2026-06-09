import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, Plus, Image, Video, FileText, Link, HelpCircle, Sparkles, 
  Share2, Download, Trash2, CheckCircle2, AlertOctagon, RefreshCw, 
  Mic, MicOff, Volume2, Info, Check, ShieldCheck, DownloadCloud, FileUp
} from 'lucide-react';
import { ChatSession, Message, Attachment, ClassificationData, User } from '../types';

interface ChatWorkspaceProps {
  activeSession: ChatSession | null;
  onSendMessage: (content: string, attachments: Attachment[]) => Promise<void>;
  onDeleteSession: (id: string) => void;
  isLoading: boolean;
  onNewSession: (mode: 'classification' | 'assistant') => void;
  currentUser: User | null;
}

export default function ChatWorkspace({ 
  activeSession, 
  onSendMessage, 
  onDeleteSession,
  isLoading,
  onNewSession,
  currentUser
}: ChatWorkspaceProps) {
  const [inputText, setInputText] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<Attachment[]>([]);
  const [showUploadMenu, setShowUploadMenu] = useState(false);
  const [isRecordMode, setIsRecordMode] = useState(false);
  const [isSpeakingMsgId, setIsSpeakingMsgId] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  
  // Modals / Sharing State
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeSession?.messages, isLoading]);

  // Handle Drag & Drop Upload listeners
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processUploadedFile(e.dataTransfer.files[0]);
    }
  };

  // Convert files to Base64 and query parsing endpoint
  const processUploadedFile = async (file: File) => {
    try {
      setUploadLoading(true);
      const reader = new FileReader();
      
      reader.onload = async (event) => {
        const base64Data = event.target?.result?.toString().split(',')[1] || '';
        
        const payload = {
          name: file.name,
          type: file.type || 'text/plain',
          size: file.size,
          base64Data
        };

        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        
        if (data.success) {
          setUploadedFiles(prev => [...prev, data.attachment]);
        }
      };
      
      reader.readAsDataURL(file);
    } catch (err) {
      console.error('File parsing failure', err);
    } finally {
      setUploadLoading(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processUploadedFile(e.target.files[0]);
    }
  };

  const triggerLinkUpload = async () => {
    const url = prompt("Enter employee directory URL or corporate web link to parse:");
    if (!url) return;
    
    try {
      setUploadLoading(true);
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, name: 'Web link reference', type: 'text/html', size: 1200 })
      });
      const data = await res.json();
      if (data.success) {
        setUploadedFiles(prev => [...prev, data.attachment]);
      }
    } catch {
      alert("Error parsing link coordinate structures.");
    } finally {
      setUploadLoading(false);
    }
  };

  // HTML5 Web Speech recognition (Voice Input)
  useEffect(() => {
    const SpeechObj = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechObj) {
      const rec = new SpeechObj();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onresult = (e: any) => {
        const transcript = e.results[0][0].transcript;
        setInputText(prev => prev + (prev ? ' ' : '') + transcript);
        setIsRecordMode(false);
      };

      rec.onerror = () => {
        setIsRecordMode(false);
      };

      rec.onend = () => {
        setIsRecordMode(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  const toggleVoiceRecord = () => {
    if (!recognitionRef.current) {
      alert("Web speech-to-text recognition is not supported in your browser client.");
      return;
    }

    if (isRecordMode) {
      recognitionRef.current.stop();
      setIsRecordMode(false);
    } else {
      setIsRecordMode(true);
      recognitionRef.current.start();
    }
  };

  // Voice Output (Speech Synthesis) Speak response back
  const handleTTSVoiceOutput = (msgId: string, content: string, forceRate?: number) => {
    if (!('speechSynthesis' in window)) {
      alert("Speech synthesis is not supported on this browser context.");
      return;
    }

    const targetRate = forceRate !== undefined ? forceRate : playbackRate;

    if (isSpeakingMsgId === msgId && !forceRate) {
      window.speechSynthesis.cancel();
      setIsSpeakingMsgId(null);
    } else {
      window.speechSynthesis.cancel();
      // Remove markdowns for cleaner voice synthesis
      const cleanText = content.replace(/[*#`_\-]/g, '').slice(0, 450); // capped for duration
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = targetRate;
      
      utterance.onend = () => {
        setIsSpeakingMsgId(null);
      };
      
      setIsSpeakingMsgId(msgId);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Submit current fields to chat handler
  const handleSendSubmit = async () => {
    if (!inputText.trim() && uploadedFiles.length === 0) return;
    const content = inputText;
    const files = [...uploadedFiles];
    
    setInputText('');
    setUploadedFiles([]);
    setShowUploadMenu(false);

    await onSendMessage(content, files);
  };

  // Export helper download chats
  const handleDownloadChat = (format: 'txt' | 'docx' | 'pdf') => {
    if (!activeSession) return;
    
    let extension = 'txt';
    let mimeType = 'text/plain';
    let outputString = `Smart Service Desk AI - Session Export\n`;
    outputString += `==========================================\n`;
    outputString += `Session Title: ${activeSession.title}\n`;
    outputString += `Mode: ${activeSession.mode.toUpperCase()}\n`;
    outputString += `Export Date: ${new Date().toLocaleString()}\n\n`;

    activeSession.messages.forEach(msg => {
      const roleName = msg.role === 'user' ? 'EMPLOYEE' : 'AUTOMATED AI CLASSIFIER';
      outputString += `[${roleName}] (${new Date(msg.createdAt).toLocaleTimeString()}):\n`;
      outputString += `${msg.content}\n`;
      
      if (msg.isClassification && msg.classificationData) {
        const c = msg.classificationData;
        outputString += `--- MODEL CLASSIFICATION DIAGNOSTICS ---\n`;
        outputString += `Category: ${c.category}\n`;
        outputString += `Priority: ${c.priority}\n`;
        outputString += `Sentiment: ${c.sentiment}\n`;
        outputString += `Assignment Group: ${c.assignmentGroup}\n`;
        outputString += `Confidence: ${c.confidence}%\n`;
        outputString += `Root Cause: ${c.rootCause}\n`;
        outputString += `Solutions Checklist: ${c.solutions.join('; ')}\n`;
        outputString += `Reference Articles: ${c.articles.join('; ')}\n`;
      }
      outputString += `\n------------------------------------------\n`;
    });

    if (format === 'docx') {
      extension = 'doc';
      mimeType = 'application/msword';
    } else if (format === 'pdf') {
      // Direct print simulation / styled preview sheet
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Smart Service Desk AI - Export</title>
              <style>
                body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #1f2937; line-height: 1.6; }
                header { border-bottom: 2px solid #e5e7eb; padding-bottom: 20px; margin-bottom: 30px; }
                h1 { margin: 0; color: #4f46e5; font-size: 24px; }
                .msg { margin-bottom: 25px; padding: 15px; border-radius: 8px; background: #f9fafb; border-left: 4px solid #6366f1; }
                .msg.user { border-left-color: #10b981; }
                .meta { font-size: 11px; color: #6b7280; font-family: monospace; display: block; margin-bottom: 8px; }
                .diag { background: #f3f4f6; padding: 12px; border: 1px solid #e5e7eb; border-radius: 6px; font-size: 13px; margin-top: 10px; }
              </style>
            </head>
            <body>
              <header>
                <h1>Smart Service Desk Ticket Report</h1>
                <p><strong>Session ID:</strong> ${activeSession.id}<br><strong>Export UTC Time:</strong> ${new Date().toISOString()}</p>
              </header>
              ${activeSession.messages.map(msg => `
                <div class="msg ${msg.role}">
                  <span class="meta">${msg.role.toUpperCase()} - ${new Date(msg.createdAt).toLocaleTimeString()}</span>
                  <p>${msg.content.replace(/\n/g, '<br>')}</p>
                  ${msg.isClassification && msg.classificationData ? `
                    <div class="diag">
                      <strong>AI Ticket Classification Data:</strong><br>
                      • Category: ${msg.classificationData.category}<br>
                      • Priority: ${msg.classificationData.priority}<br>
                      • Sentiment Score: ${msg.classificationData.sentiment}<br>
                      • Recommended Assignment Team: ${msg.classificationData.assignmentGroup}<br>
                      • confidence Score: ${msg.classificationData.confidence}%<br><br>
                      <strong>Predicted Root Cause:</strong> ${msg.classificationData.rootCause}
                    </div>
                  ` : ''}
                </div>
              `).join('')}
              <script>window.onload = function() { window.print(); }</script>
            </body>
          </html>
        `);
        printWindow.document.close();
        return;
      }
    }

    const blob = new Blob([outputString], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `service_desk_analysis_${activeSession.id}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleShareLink = () => {
    const fakeLink = `${window.location.origin}/share/chat/${activeSession?.id || 'session-keys'}`;
    navigator.clipboard.writeText(fakeLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const getPriorityColor = (lvl: string) => {
    switch (lvl) {
      case 'Critical': return 'bg-red-500/10 text-red-400 border-red-500/25';
      case 'High': return 'bg-amber-500/10 text-amber-400 border-amber-500/25';
      case 'Medium': return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25';
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/25';
    }
  };

  return (
    <div 
      className={`flex-1 flex flex-col bg-[#0A0A0B] text-white relative h-full ${
        dragActive ? 'ring-2 ring-indigo-500 ring-inset bg-indigo-950/15' : ''
      }`}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
    >
      {/* File Drag Over Overlay Alert */}
      {dragActive && (
        <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center border-3 border-dashed border-white/20 rounded-xl m-4 pointer-events-none">
          <FileUp className="w-16 h-16 animate-pulse text-indigo-400 mb-2" />
          <p className="text-lg font-semibold">Drag & Drop Ticket Attachments Directly</p>
          <p className="text-xs text-gray-400 font-mono">Accepts PNG, JPG, JPEG, MP4, PDF, DOCX, TXT, CSV</p>
        </div>
      )}

      {/* Top action header */}
      <div className="h-16 border-b border-white/10 flex justify-between items-center px-6 shrink-0 bg-white/5 backdrop-blur-sm z-20">
        <div className="flex items-center gap-2">
          {activeSession ? (
            <>
              <span className={`w-2.5 h-2.5 rounded-full ${
                activeSession.mode === 'classification' ? 'bg-indigo-400' : 'bg-emerald-400'
              }`} />
              <h1 className="text-sm font-semibold text-white max-w-[200px] md:max-w-xs truncate font-sans">
                {activeSession.title}
              </h1>
              <span className="text-[10px] font-mono bg-white/10 px-2 py-0.5 rounded text-gray-400 uppercase tracking-wider">
                {activeSession.mode} mode
              </span>
            </>
          ) : (
            <span className="text-sm text-gray-400 font-mono">No Active Workspace Selected</span>
          )}
        </div>

        {activeSession && (
          <div className="flex items-center gap-1.5">
            {/* Share link button */}
            <button
              onClick={() => setShowShareModal(true)}
              id="btn-share-chat"
              className="p-1.5 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 rounded-lg text-xs flex items-center gap-1 transition-all"
            >
              <Share2 className="w-4 h-4" />
              <span className="hidden md:inline">Share</span>
            </button>

            {/* Download dropdown options */}
            <div className="relative group">
              <button
                id="btn-export-chat"
                className="p-1.5 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 rounded-lg text-xs flex items-center gap-1 transition-all"
              >
                <Download className="w-4 h-4" />
                <span className="hidden md:inline">Export</span>
              </button>
              {/* Export floating options */}
              <div className="absolute right-0 top-full mt-1.5 w-32 bg-[#111112] border border-white/10 rounded-lg shadow-xl py-1 hidden group-hover:block hover:block z-30 font-sans text-xs">
                <button onClick={() => handleDownloadChat('txt')} className="w-full text-left px-3 py-2 hover:bg-white/5 text-gray-300 hover:text-white flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" /> TXT Format
                </button>
                <button onClick={() => handleDownloadChat('docx')} className="w-full text-left px-3 py-2 hover:bg-white/5 text-gray-300 hover:text-white flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-blue-400" /> Word DOCX
                </button>
                <button onClick={() => handleDownloadChat('pdf')} className="w-full text-left px-3 py-2 hover:bg-white/5 text-gray-300 hover:text-white flex items-center gap-1.5">
                  <DownloadCloud className="w-3.5 h-3.5 text-rose-400" /> PDF Report
                </button>
              </div>
            </div>

            {/* Trash button */}
            <button
              onClick={() => onDeleteSession(activeSession.id)}
              id="btn-trash-chat"
              className="p-1.5 bg-rose-950/25 hover:bg-rose-900/35 text-rose-400 hover:text-rose-300 border border-rose-900/20 rounded-lg hover:scale-102 transition-all cursor-pointer"
              title="Delete active workspace"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Main stream box */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6 custom-scrollbar z-10">
        {!activeSession ? (
          /* Empty Workspace Greeting card */
          <div className="h-full flex items-center justify-center">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-md text-center p-8 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md"
            >
              <Sparkles className="w-12 h-12 text-indigo-400 mx-auto mb-4 animate-pulse" />
              <h3 className="text-xl font-sans font-semibold tracking-tight mb-2">Welcome to your AI workspace</h3>
              <p className="text-xs text-gray-400 font-sans leading-relaxed mb-6">
                Submit an enterprise ticketing incident to automatically classify its parameters or launch an assistant session for live Q&A diagnostics.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  id="btn-new-classification"
                  onClick={() => onNewSession('classification')}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-sans text-xs py-2 px-3 rounded-lg font-medium transition-all cursor-pointer shadow-lg shadow-indigo-600/10"
                >
                  Classification Mode
                </button>
                <button
                  type="button"
                  id="btn-new-assistant"
                  onClick={() => onNewSession('assistant')}
                  className="bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 font-sans text-xs py-2 px-3 rounded-lg font-medium transition-all cursor-pointer"
                >
                  AI Assistant Mode
                </button>
              </div>
            </motion.div>
          </div>
        ) : activeSession.messages.length === 0 ? (
          /* Empty convo state guidelines */
          <div className="h-full flex flex-col justify-center items-center">
            <div className="max-w-xl text-center space-y-4">
              <span className="text-[10px] font-mono font-medium text-indigo-400 bg-indigo-500/5 px-2.5 py-1 rounded-full border border-white/10 uppercase tracking-widest block mx-auto w-fit">
                Active System: {activeSession.mode.toUpperCase()} WORKSPACE
              </span>
              <h2 className="text-2xl font-serif font-medium tracking-tight text-white mb-2">
                {activeSession.mode === 'classification' 
                  ? 'Submit Ticket for Deep Learning Analysis' 
                  : 'Talk with Smart Desk AI'}
              </h2>
              <p className="text-xs text-gray-400 leading-relaxed font-sans max-w-lg mx-auto">
                {activeSession.mode === 'classification'
                  ? 'Paste details of system outages, broken applications, or credentials locks. The machine learning pipeline categorizes features, handles sentiment scoring, identifies root causes, and generates checklists.'
                  : 'Ask advanced operations questions, upload technical network logs/images for summaries, draft corporate documentation writeups, or generate audit summaries.'}
              </p>

              {/* Preset suggestion templates */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-4 text-left max-w-lg mx-auto font-sans">
                {activeSession.mode === 'classification' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setInputText("My third-floor Wi-Fi access point disconnects from corporate VPN logs every few minutes. Internet is extremely slow.")}
                      className="p-3 bg-[#111112]/50 hover:bg-[#111112]/85 border border-white/10 rounded-xl text-left hover:border-indigo-500/50 transition-all text-xs text-gray-300 cursor-pointer"
                    >
                      <span className="font-mono text-[9px] text-indigo-400 block mb-1">NETWORK FAULT:</span>
                      "Global VPN keeps disconnecting on third floor."
                    </button>
                    <button
                      type="button"
                      onClick={() => setInputText("Need to request a fresh issue MacBook Pro and external monitors for marketing coordinator starting on Monday.")}
                      className="p-3 bg-[#111112]/50 hover:bg-[#111112]/85 border border-white/10 rounded-xl text-left hover:border-indigo-500/50 transition-all text-xs text-gray-300 cursor-pointer"
                    >
                      <span className="font-mono text-[9px] text-indigo-400 block mb-1">EQUIPMENT PROVISIONING:</span>
                      "Onboarding equipment keys setup for marketing hiles."
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setInputText("Draft a complete corporate Knowledge Base documentation article addressing typical Outlook cached file corrupted errors.")}
                      className="p-3 bg-[#111112]/50 hover:bg-[#111112]/85 border border-white/10 rounded-xl text-left hover:border-indigo-500/50 transition-all text-xs text-gray-300 cursor-pointer"
                    >
                      <span className="font-mono text-[9px] text-emerald-400 block mb-1">DOCUMENT DRAFT:</span>
                      "Draft knowledge article for OutlookOST profiles error."
                    </button>
                    <button
                      type="button"
                      onClick={() => setInputText("Explain standard security mitigation rules to filter phishing CEO card scams in enterprise servers.")}
                      className="p-3 bg-[#111112]/50 hover:bg-[#111112]/85 border border-white/10 rounded-xl text-left hover:border-indigo-500/50 transition-all text-xs text-gray-300 cursor-pointer"
                    >
                      <span className="font-mono text-[9px] text-emerald-400 block mb-1">SECURITY ANALYSIS:</span>
                      "Explain mitigations for suspicious spoof email scams."
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Convo Messages loop thread */
          activeSession.messages.map((msg) => (
            <div 
              key={msg.id} 
              className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {/* Left Profile icon for response message */}
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-lg bg-indigo-600/10 text-indigo-400 border border-white/10 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4.5 h-4.5" />
                </div>
              )}

              <div className={`max-w-[85%] space-y-2`}>
                {/* Visual attachments previews */}
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2 justify-end mb-2">
                    {msg.attachments.map((att, index) => (
                      <div key={index} className="bg-[#111112] border border-white/10 rounded-lg p-2 flex items-center gap-2 text-xs font-mono">
                        <FileText className="w-4 h-4 text-indigo-400" />
                        <div>
                          <span className="text-white block max-w-[120px] truncate">{att.name}</span>
                          <span className="text-[10px] text-gray-400">({Math.round(att.size/1024)} KB)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Msg text bubble wrapper */}
                <div className={`p-4 rounded-2xl font-sans text-sm leading-relaxed ${
                  msg.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-br-none font-medium text-white' 
                    : 'bg-white/5 border border-white/10 text-gray-200 rounded-bl-none'
                }`}>
                  <div className="whitespace-pre-line prose prose-invert prose-xs max-w-none">
                    {msg.content}
                  </div>

                  {/* AI Extra Speech controls */}
                  {msg.role === 'assistant' && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-2 pt-2 border-t border-white/5 text-gray-400 select-none">
                      <button 
                        onClick={() => handleTTSVoiceOutput(msg.id, msg.content)}
                        className={`hover:text-indigo-400 transition-colors flex items-center gap-1 text-[10px] uppercase tracking-wider font-mono cursor-pointer`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        {isSpeakingMsgId === msg.id ? 'Stop Speech' : 'Listen Voice'}
                      </button>

                      {/* Speed Controls */}
                      <div className="flex items-center gap-1.5 text-[10px] font-mono">
                        <span className="text-gray-500 text-[9px]">Speed:</span>
                        {([1, 1.5, 2] as const).map((r) => (
                          <button
                            key={r}
                            onClick={() => {
                              setPlaybackRate(r);
                              if (isSpeakingMsgId === msg.id) {
                                handleTTSVoiceOutput(msg.id, msg.content, r);
                              }
                            }}
                            className={`px-1.5 py-0.5 rounded font-bold transition-all cursor-pointer ${
                              playbackRate === r 
                                ? 'text-indigo-400 bg-indigo-500/10 border border-indigo-500/20' 
                                : 'text-gray-400 hover:text-white border border-transparent'
                            }`}
                          >
                            {r}x
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* SPECIAL TICKET AUTOMATED ML DIAGNOSTICS CARD */}
                {msg.isClassification && msg.classificationData && (
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl shadow-xl overflow-hidden"
                  >
                    {/* Header bar */}
                    <div className="bg-white/5 px-4 py-3 border-b border-white/10 flex items-center justify-between">
                      <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" /> Classifier ML Profile Output
                      </span>
                      <span className="text-[10px] font-mono text-gray-500">
                        Model: {msg.classificationData.modelVersion || 'smart-classifier-v2.1'}
                      </span>
                    </div>

                    {/* Param grid */}
                    <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-3 bg-transparent">
                      {/* Predicted Category */}
                      <div className="bg-[#1A1B1E]/60 p-2.5 rounded-xl border border-white/10">
                        <span className="text-[9px] font-mono text-gray-400 uppercase tracking-wide block">Predicted Category</span>
                        <span className="text-white text-xs font-semibold block mt-1 truncate">{msg.classificationData.category}</span>
                      </div>

                      {/* Predicted Priority */}
                      <div className="bg-[#1A1B1E]/60 p-2.5 rounded-xl border border-white/10">
                        <span className="text-[9px] font-mono text-gray-400 uppercase tracking-wide block">Priority Level</span>
                        <span className={`inline-block mt-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${getPriorityColor(msg.classificationData.priority)}`}>
                          {msg.classificationData.priority}
                        </span>
                      </div>

                      {/* Sentiment Diagnostics */}
                      <div className="bg-[#1A1B1E]/60 p-2.5 rounded-xl border border-white/10 font-sans">
                        <span className="text-[9px] font-mono text-gray-400 uppercase tracking-wide block">Felt Sentiment</span>
                        <span className="text-gray-200 text-xs mt-1 block truncate font-medium">{msg.classificationData.sentiment}</span>
                      </div>

                      {/* Recommend Group */}
                      <div className="bg-[#1A1B1E]/60 p-2.5 rounded-xl border border-white/10">
                        <span className="text-[9px] font-mono text-gray-400 uppercase tracking-wide block">Assignment Target</span>
                        <span className="text-indigo-300 text-xs font-medium block mt-1 truncate">{msg.classificationData.assignmentGroup}</span>
                      </div>
                    </div>

                    {/* Confidence score progress bar */}
                    <div className="px-4 pb-3 pt-1 border-b border-white/10">
                      <div className="flex justify-between items-center text-[10px] font-mono text-gray-400 mb-1">
                        <span>MODEL CLASSIFIER CONFIDENCE</span>
                        <span className="text-teal-400 font-bold">{msg.classificationData.confidence}%</span>
                      </div>
                      <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                        <div 
                          className="bg-gradient-to-r from-indigo-500 to-teal-400 h-1.5 rounded-full transition-all duration-1000"
                          style={{ width: `${msg.classificationData.confidence}%` }}
                        />
                      </div>
                    </div>

                    <div className="p-4 space-y-4">
                      {/* Identified Root Cause console block */}
                      <div className="bg-[#0A0A0B]/60 p-3 rounded-xl border border-white/10 font-mono text-xs">
                        <span className="text-rose-400 font-semibold block mb-1 font-sans">🔴 PROBABLE ROOT CAUSE DETECTED:</span>
                        <p className="text-gray-300 leading-relaxed font-sans">{msg.classificationData.rootCause}</p>
                      </div>

                      {/* Suggested Resolution check lists */}
                      <div>
                        <span className="text-xs font-semibold text-white block mb-2">⚡ Suggested Incident Checklist:</span>
                        <div className="space-y-2">
                          {msg.classificationData.solutions.map((sol, index) => (
                            <div key={index} className="flex gap-2.5 items-start text-xs text-gray-300 bg-[#111112]/50 p-2 rounded-lg border border-white/10">
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                              <span className="font-sans font-medium">{sol}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Suggested articles */}
                      <div className="pt-2 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-2">
                        {msg.classificationData.articles.map((art, idx) => (
                          <div key={idx} className="bg-[#111112] border border-white/10 p-2.5 rounded-xl flex items-center justify-between text-xs hover:border-white/20 transition-all">
                            <span className="text-indigo-200 truncate pr-2 font-mono font-medium">{art}</span>
                            <span className="text-[9px] uppercase tracking-wider font-mono text-indigo-400 px-1.5 py-0.5 bg-indigo-500/15 rounded">View Info</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* User Profile display icon */}
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-lg overflow-hidden bg-indigo-600 text-white flex items-center justify-center shrink-0 font-semibold font-mono text-xs shadow border border-white/10">
                  {currentUser?.profileImage ? (
                    <img 
                      referrerPolicy="no-referrer"
                      src={currentUser.profileImage} 
                      alt={currentUser?.name} 
                      className="w-full h-full object-cover" 
                    />
                  ) : (
                    currentUser ? currentUser.name.split(' ').map((n: string) => n[0]).join('') : 'U'
                  )}
                </div>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Uploaded File Previews dock */}
      {uploadedFiles.length > 0 && (
        <div className="px-6 py-2.5 border-t border-white/10 bg-[#0A0A0B] flex flex-wrap gap-2.5 z-20">
          {uploadedFiles.map((f, idx) => (
            <div key={idx} className="bg-[#111112] border border-white/10 rounded-xl p-2 flex items-center gap-2 relative">
              <div className="bg-indigo-600/10 text-indigo-400 p-1 rounded">
                <FileText className="w-4 h-4" />
              </div>
              <div className="text-xs font-mono">
                <span className="text-white block max-w-[120px] truncate">{f.name}</span>
                <span className="text-[10px] text-indigo-400">({Math.round(f.size/1024)} KB) Scanned</span>
              </div>
              <button
                onClick={() => setUploadedFiles(prev => prev.filter((_, i) => i !== idx))}
                className="absolute -top-1.5 -right-1.5 bg-gray-800 rounded-full hover:bg-gray-600 text-gray-400 hover:text-white p-0.5 border border-gray-700 transition"
              >
                <Check className="w-3 h-3 text-emerald-400" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Bottom workspace input bar controls */}
      {activeSession && (
        <div className="p-4 border-t border-white/10 bg-[#0A0A0B] z-20">
          <div className="relative flex items-center max-w-4xl mx-auto">
            
            {/* Input wrap container with dragover indicator borders */}
            <div className="w-full relative flex items-center rounded-xl bg-[#111112] border border-white/10 shadow-lg focus-within:border-indigo-500/60 focus-within:ring-1 focus-within:ring-indigo-500/40 transition-all">
              
              {/* Plus button upload triggers */}
              <div className="relative pl-2.5">
                <button
                  type="button"
                  id="btn-upload-trigger"
                  onClick={() => setShowUploadMenu(!showUploadMenu)}
                  className="p-1.5 hover:bg-white/5 text-gray-400 hover:text-white rounded-lg transition-all"
                >
                  <Plus className={`w-5 h-5 transition-transform ${showUploadMenu ? 'rotate-45' : ''}`} />
                </button>
                {/* Upload menus popover hover dropdown content */}
                <AnimatePresence>
                  {showUploadMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 15 }}
                      className="absolute left-0 bottom-full mb-3 w-40 bg-[#111112] border border-white/10 rounded-xl shadow-2xl py-1.5 font-sans text-xs z-30"
                    >
                      <button onClick={() => fileInputRef.current?.click()} className="w-full text-left px-3 py-2 hover:bg-white/5 text-gray-300 hover:text-white flex items-center gap-2 cursor-pointer">
                        <Image className="w-4 h-4 text-emerald-400" /> Scanned OCR Image
                      </button>
                      <button onClick={() => fileInputRef.current?.click()} className="w-full text-left px-3 py-2 hover:bg-[#111112] text-gray-300 hover:text-white flex items-center gap-2 cursor-pointer">
                        <FileText className="w-4 h-4 text-indigo-400" /> PDF Document
                      </button>
                      <button onClick={() => fileInputRef.current?.click()} className="w-full text-left px-3 py-2 hover:bg-[#111112] text-gray-300 hover:text-white flex items-center gap-2 cursor-pointer">
                        <FileText className="w-4 h-4 text-teal-400" /> CSV Database
                      </button>
                      <button onClick={() => fileInputRef.current?.click()} className="w-full text-left px-3 py-2 hover:bg-[#111112] text-gray-300 hover:text-white flex items-center gap-2 cursor-pointer">
                        <Video className="w-4 h-4 text-rose-400" /> Video Log file
                      </button>
                      <button onClick={triggerLinkUpload} className="w-full text-left px-3 py-2 hover:bg-[#111112] text-gray-300 hover:text-white flex items-center gap-2 cursor-pointer">
                        <Link className="w-4 h-4 text-amber-400" /> Corporate Web URL
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Hidden file selector trigger bindings */}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileSelect} 
                className="hidden" 
                accept=".png,.jpg,.jpeg,.mp4,.pdf,.docx,.txt,.csv"
              />

              {/* Text Input area */}
              <input
                type="text"
                id="chat-input"
                disabled={isLoading || uploadLoading}
                placeholder={
                  activeSession.mode === 'classification'
                    ? "Enter system ticket parameters (e.g., WiFi access cuts off)..."
                    : "Ask AI Assistant troubleshooting guidelines, KB details..."
                }
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendSubmit();
                }}
                className="w-full bg-transparent text-sm pl-2.5 pr-12 py-3 focus:outline-none placeholder-gray-500 font-sans text-white border-0 focus:ring-0"
              />

              {/* Right panel side operations controls: mic, send */}
              <div className="flex items-center gap-1.5 pr-2.5 shrink-0">
                {/* Voice Record Mic Trigger */}
                <button
                  type="button"
                  onClick={toggleVoiceRecord}
                  title="Speech voice translation"
                  className={`p-1.5 hover:bg-white/5 rounded-lg transition-all cursor-pointer ${
                    isRecordMode ? 'bg-[#1A1112] text-rose-400 border border-rose-500/20' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {isRecordMode ? <MicOff className="w-4.5 h-4.5 animate-pulse" /> : <Mic className="w-4.5 h-4.5" />}
                </button>

                {/* Send action trigger button */}
                <button
                  type="button"
                  id="btn-send-msg"
                  disabled={isLoading || uploadLoading || (!inputText.trim() && uploadedFiles.length === 0)}
                  onClick={handleSendSubmit}
                  className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white disabled:bg-indigo-800 rounded-lg transition-all cursor-pointer shadow hover:scale-102"
                >
                  {isLoading || uploadLoading ? (
                    <RefreshCw className="w-4.5 h-4.5 animate-spin" />
                  ) : (
                    <Send className="w-4.5 h-4.5" />
                  )}
                </button>
              </div>

            </div>
          </div>
          {/* Subtext tips */}
          <p className="text-[10px] text-center text-gray-500 font-sans mt-2">
            Smart Service Desk ML pipeline is currently running. Press <kbd className="bg-white/5 px-1 py-0.5 border border-white/10 rounded text-gray-400">Ctrl</kbd>+<kbd className="bg-white/5 px-1 py-0.5 border border-white/10 rounded text-gray-400">Enter</kbd> to execute submissions.
          </p>
        </div>
      )}

      {/* SHARE MODAL */}
      <AnimatePresence>
        {showShareModal && (
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#111112] border border-white/10 p-6 rounded-2xl w-full max-w-md shadow-2xl font-sans"
            >
              <h3 className="text-lg font-semibold mb-2">Share Active Analyst Conversation</h3>
              <p className="text-xs text-gray-400 mb-4 leading-relaxed">
                Provide external employees direct reading permissions of this ticket classification context parameters. Shared credentials pass secure access parameters locks.
              </p>
              
              <div className="flex gap-2 mb-6">
                <input
                  type="text"
                  readOnly
                  value={`${window.location.origin}/share/chat/${activeSession?.id || 'session-keys'}`}
                  className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-gray-300 focus:outline-none"
                />
                <button
                  onClick={handleShareLink}
                  className="bg-indigo-600 hover:bg-indigo-500 px-4 rounded-lg text-xs font-medium shrink-0 flex items-center gap-1 transition cursor-pointer text-white"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : 'Copy'}
                </button>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => setShowShareModal(false)}
                  className="bg-white/5 hover:bg-white/10 px-4 py-2 text-gray-300 rounded-lg text-xs font-medium transition cursor-pointer"
                >
                  Close Options
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
