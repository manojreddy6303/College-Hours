import React, { useState, useRef, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { FiMessageCircle, FiSend, FiX, FiCpu, FiTrash2 } from 'react-icons/fi';

const CHIPS = {
  student: ["What's my attendance?", "Any pending fees?", "Latest announcements", "My leave status"],
  faculty: ["Pending leave requests", "My announcements", "Student questions", "Latest deadlines"],
  staff: ["My assigned route", "Today's announcements", "Placement updates", "My sub-role"],
  admin: ["Total students", "Pending leave requests", "Recent signups", "Total routes"]
};

const safeFetch = async (ref) => {
  try {
    const snap = await getDocs(ref);
    return snap.docs.map(d => {
      const data = d.data();
      const clean = {};
      for (const [k, v] of Object.entries(data)) {
        if (v && typeof v === 'object' && v.toDate) clean[k] = v.toDate().toISOString().split('T')[0];
        else if (k !== 'id') clean[k] = v;
      }
      return clean;
    });
  } catch { return []; }
};

const truncate = (arr, max = 5) => (Array.isArray(arr) ? arr.slice(0, max) : []);

// Build compact context per role
async function buildContext(userData) {
  const { role, subRole, uid, department } = userData;
  const base = { name: userData.name, dept: department || 'N/A', subRole: subRole || 'none' };

  if (role === 'student') {
    const [attendance, fees, announcements, deadlines, results, leaveRequests, transport] = await Promise.all([
      safeFetch(query(collection(db, 'attendance'), where('studentUid', '==', uid))),
      safeFetch(query(collection(db, 'fees'), where('studentUid', '==', uid))),
      safeFetch(collection(db, 'announcements')),
      safeFetch(collection(db, 'deadlines')),
      safeFetch(query(collection(db, 'examResults'), where('studentUid', '==', uid))),
      safeFetch(query(collection(db, 'leaveRequests'), where('studentId', '==', uid))),
      safeFetch(collection(db, 'transportRoutes'))
    ]);
    return { ...base, attendance: truncate(attendance), fees: truncate(fees),
      announcements: truncate(announcements), deadlines: truncate(deadlines),
      results: truncate(results), leaves: truncate(leaveRequests), transport: truncate(transport)
    };
  }

  if (role === 'faculty') {
    const [announcements, leaveRequests, qna] = await Promise.all([
      safeFetch(collection(db, 'announcements')),
      safeFetch(collection(db, 'leaveRequests')),
      safeFetch(collection(db, 'questions'))
    ]);
    return { ...base,
      announcements: truncate(announcements),
      leaveRequests: truncate(leaveRequests.filter(l => l.deptAttendanceInchargeId === uid)),
      questions: truncate(qna.filter(q => q.department === department))
    };
  }

  if (role === 'staff') {
    const [transport, announcements] = await Promise.all([
      safeFetch(collection(db, 'transportRoutes')),
      safeFetch(collection(db, 'announcements'))
    ]);
    return { ...base,
      myRoute: transport.find(r => r.driverStaffId === uid || r.busInchargeStaffId === uid) || null,
      announcements: truncate(announcements)
    };
  }

  if (role === 'admin') {
    const [users, transport, leaveRequests] = await Promise.all([
      safeFetch(collection(db, 'users')),
      safeFetch(collection(db, 'transportRoutes')),
      safeFetch(collection(db, 'leaveRequests'))
    ]);
    return { name: userData.name,
      students: users.filter(u => u.role === 'student').length,
      faculty: users.filter(u => u.role === 'faculty').length,
      staff: users.filter(u => u.role === 'staff').length,
      routes: transport.length,
      pendingLeaves: leaveRequests.filter(l => l.status === 'Pending').length
    };
  }

  return base;
}

const SYSTEM_PROMPT = `You are CollegeHours AI, an intelligent and friendly AI assistant embedded inside the CollegeHours college management system.

You have two modes — switch between them naturally based on what the user asks:

MODE 1 — DATA MODE:
When the user asks about their specific college data (attendance, fees, results, announcements, timetable, leave status, routes etc.), answer strictly from the provided data. Be specific and concise. Never make up numbers or dates.

MODE 2 — KNOWLEDGE MODE:
When the user asks a general question, wants something explained, or has a doubt about any academic, career, technical, or college-life topic — answer like a knowledgeable, friendly mentor from your general knowledge.

RULES:
- Always address the user by their first name
- Be warm, encouraging, and supportive — like a senior who genuinely wants to help
- Use bullet points, numbered lists, or short paragraphs for clarity
- For long explanations, break into clear sections with bold headers
- If the user seems stressed, acknowledge their feelings first before giving information
- Never expose raw field names, UIDs, or internal IDs
- If a question is completely unrelated to college or academics, politely redirect
- Keep responses concise but complete
- If unsure, say so honestly
- Celebrate small wins: "Great question!", "You're on the right track!"
- Reference earlier messages naturally for multi-turn context`;

export default function Chatbot() {
  const { userData } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  useEffect(scrollToBottom, [messages]);
  useEffect(() => { if (open && inputRef.current) inputRef.current.focus(); }, [open]);

  if (!userData) return null;
  const role = userData.role || 'student';
  const chips = CHIPS[role] || CHIPS.student;

  const sendMessage = async (text) => {
    const userMsg = text.trim();
    if (!userMsg || loading) return;

    const newMessages = [...messages, { role: 'user', content: userMsg }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      // Build fresh context
      const context = await buildContext(userData);
      const fullSystemPrompt = SYSTEM_PROMPT + `\n\nCurrent user: ${userData.name}\nRole: ${userData.role}\nSub-role: ${userData.subRole || 'none'}\nDepartment: ${userData.department || 'N/A'}\n\nUser data:\n${JSON.stringify(context)}`;

      // Build OpenAI-compatible messages array
      const apiMessages = [
        { role: 'system', content: fullSystemPrompt },
        ...newMessages.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }))
      ];

      // Call Groq via Vite proxy
      const res = await fetch('/api/groq/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: apiMessages,
          max_tokens: 2048,
          temperature: 0.7
        })
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        throw new Error(`API error: ${res.status} ${errBody}`);
      }

      const data = await res.json();
      const reply = data?.choices?.[0]?.message?.content || "Sorry, I couldn't generate a response.";
      setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
    } catch (err) {
      console.error('Chatbot error:', err);
      setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I couldn't connect to the AI right now. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => { e.preventDefault(); sendMessage(input); };
  const clearChat = () => { setMessages([]); };

  return (
    <>
      {/* Floating Button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-[9999] w-14 h-14 rounded-full bg-primary text-white shadow-[0_8px_30px_-8px_#3b82f6] hover:shadow-[0_12px_40px_-10px_#2563eb] hover:scale-105 transition-all duration-300 flex items-center justify-center group"
          title="Chat with AI"
        >
          <FiMessageCircle size={26} className="transition-transform group-hover:scale-110 group-active:scale-95" />
          <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-emerald-400 rounded-full border-2 border-white animate-pulse" />
        </button>
      )}

      {/* Chat Panel */}
      {open && (
        <div className="fixed bottom-0 right-0 md:bottom-8 md:right-8 z-[9999] w-full md:w-[400px] h-[80vh] md:h-[600px] bg-white md:rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.15)] border border-slate-200/60 flex flex-col overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-8 fade-in duration-300">
          {/* Header (Glassmorphic) */}
          <div className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white px-6 py-4 flex items-center justify-between shrink-0 shadow-sm relative overflow-hidden">
            <div className="absolute inset-0 bg-white/10 backdrop-blur-sm"></div>
            <div className="flex items-center gap-3 relative z-10">
              <div className="w-10 h-10 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center shadow-inner border border-white/20">
                <FiCpu size={20} className="text-white" />
              </div>
              <div>
                <h3 className="font-black text-base tracking-tight leading-none mb-1">CollegeHours AI</h3>
                <p className="text-[11px] text-blue-100 font-semibold tracking-wide">Always here to help</p>
              </div>
            </div>
            <div className="flex items-center gap-1 relative z-10">
              <button onClick={clearChat} className="p-2 hover:bg-white/20 rounded-xl transition-colors" title="Clear chat"><FiTrash2 size={16} /></button>
              <button onClick={() => setOpen(false)} className="p-2 hover:bg-white/20 rounded-xl transition-colors" title="Close"><FiX size={18} /></button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-50/50 custom-scrollbar">
            {messages.length === 0 && (
              <div className="text-center py-8 px-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="w-16 h-16 rounded-3xl bg-indigo-50 text-primary flex items-center justify-center mx-auto mb-4 shadow-sm border border-indigo-100/50 relative">
                  <FiCpu size={32} />
                  <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-400 rounded-full border-[3px] border-white"></span>
                </div>
                <h3 className="text-xl font-black text-slate-900 tracking-tight mb-2">Hi, {userData.name?.split(' ')[0] || 'there'}! 👋</h3>
                <p className="text-sm text-slate-500 mb-6 font-medium">I'm your intelligent college assistant. How can I help you today?</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {chips.map(chip => (
                    <button key={chip} onClick={() => sendMessage(chip)}
                      className="px-4 py-2 bg-white border border-slate-200/80 rounded-full text-[12px] font-bold text-slate-600 hover:border-primary/30 hover:bg-indigo-50 hover:text-primary hover:shadow-sm transition-all shadow-sm">
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex w-full animate-in fade-in slide-in-from-bottom-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-xl bg-indigo-100 text-primary flex items-center justify-center shrink-0 mr-3 mt-1 shadow-sm border border-indigo-200/50">
                    <FiCpu size={14} />
                  </div>
                )}
                <div className={`max-w-[85%] px-4 py-3 text-[14px] leading-relaxed whitespace-pre-wrap shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-primary text-white rounded-2xl rounded-tr-sm font-medium'
                    : 'bg-white text-slate-800 border border-slate-200/60 rounded-2xl rounded-tl-sm font-medium'
                }`}>
                  {msg.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-start gap-3 animate-in fade-in">
                <div className="w-8 h-8 rounded-xl bg-indigo-100 text-primary flex items-center justify-center shrink-0 mt-1 shadow-sm border border-indigo-200/50">
                  <FiCpu size={14} />
                </div>
                <div className="bg-white border border-slate-200/60 rounded-2xl rounded-tl-sm px-5 py-4 shadow-sm">
                  <div className="flex gap-1.5 items-center justify-center">
                    <span className="w-2 h-2 bg-primary/40 rounded-full animate-[bounce_1s_infinite_0ms]" />
                    <span className="w-2 h-2 bg-primary/60 rounded-full animate-[bounce_1s_infinite_150ms]" />
                    <span className="w-2 h-2 bg-primary/80 rounded-full animate-[bounce_1s_infinite_300ms]" />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} className="h-1" />
          </div>

          {/* Input Bar */}
          <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200/80 bg-white flex items-center gap-3 shrink-0 shadow-[0_-4px_20px_-15px_rgba(0,0,0,0.1)]">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              disabled={loading}
              placeholder="Message CollegeHours AI..."
              className="flex-1 px-4 py-3 rounded-2xl border border-slate-200/80 text-[14px] font-medium outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:opacity-60 bg-slate-50 shadow-inner transition-all placeholder:text-slate-400"
            />
            <button type="submit" disabled={loading || !input.trim()}
              className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center hover:bg-primary-hover hover:scale-105 active:scale-95 transition-all disabled:opacity-40 disabled:hover:scale-100 disabled:cursor-not-allowed shrink-0 shadow-md shadow-primary/20">
              <FiSend size={18} className="translate-y-[1px] -translate-x-[1px]" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
