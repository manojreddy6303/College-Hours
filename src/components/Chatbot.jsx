import React, { useState, useRef, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { FiMessageCircle, FiSend, FiX, FiCpu, FiTrash2 } from 'react-icons/fi';
import { GoogleGenerativeAI } from '@google/generative-ai';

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
      // Strip Firestore timestamps to reduce payload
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

// Build COMPACT context per role — minimal token usage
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
- Be warm, encouraging, and supportive
- Use bullet points and short paragraphs
- Never expose raw field names, UIDs, or internal IDs
- If a question is completely unrelated to college or academics, politely redirect
- Keep responses concise but complete
- If unsure, say so honestly
- Celebrate small wins: "Great question!"
- Reference earlier messages naturally for multi-turn context`;

// Initialize Gemini
let genAI = null;
let chatSession = null;

function getGenAI() {
  if (!genAI) {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) return null;
    genAI = new GoogleGenerativeAI(apiKey);
  }
  return genAI;
}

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
      const ai = getGenAI();
      if (!ai) throw new Error('API key not configured');

      // Build fresh context
      const context = await buildContext(userData);
      const contextStr = `\n\nCurrent user role: ${userData.role}\nSub-role: ${userData.subRole || 'none'}\nDepartment: ${userData.department || 'N/A'}\n\nUser data:\n${JSON.stringify(context)}`;

      // Create model with system instruction
      const model = ai.getGenerativeModel({
        model: 'gemini-2.0-flash',
        systemInstruction: SYSTEM_PROMPT + contextStr,
        generationConfig: { maxOutputTokens: 2048, temperature: 0.7 }
      });

      // Build chat history from messages (excluding the latest user message)
      const history = [];
      for (let i = 0; i < newMessages.length - 1; i++) {
        const m = newMessages[i];
        history.push({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }]
        });
      }

      // Start a chat session and send the latest message
      const chat = model.startChat({ history });
      
      // Retry with backoff for rate limits
      let lastError = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        if (attempt > 0) await new Promise(r => setTimeout(r, 3000 * Math.pow(2, attempt)));
        try {
          const result = await chat.sendMessage(userMsg);
          const reply = result.response.text();
          if (reply) {
            setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
            return;
          }
          throw new Error('Empty response');
        } catch (e) {
          lastError = e;
          if (e.message?.includes('429') || e.message?.includes('Resource has been exhausted') || e.message?.includes('quota')) {
            continue; // retry
          }
          break; // non-retryable error
        }
      }
      throw lastError;
    } catch (err) {
      console.error('Chatbot error:', err);
      const errMsg = err.message || '';
      let msg;
      if (errMsg.includes('429') || errMsg.includes('Resource has been exhausted') || errMsg.includes('quota')) {
        msg = "⏳ I'm being rate-limited by the AI service. The free tier has a limit of 15 requests per minute. Please wait a minute and try again.";
      } else if (errMsg.includes('API key')) {
        msg = "🔑 API key issue. Please check your VITE_GEMINI_API_KEY in the .env file.";
      } else {
        msg = "Sorry, I couldn't connect to the AI right now. Please try again.";
      }
      setMessages(prev => [...prev, { role: 'assistant', content: msg }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => { e.preventDefault(); sendMessage(input); };
  const clearChat = () => { setMessages([]); chatSession = null; };

  return (
    <>
      {/* Floating Button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-[9999] w-14 h-14 rounded-full bg-primary text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center group"
          title="Chat with AI"
        >
          <FiMessageCircle size={24} />
          <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-green-400 rounded-full border-2 border-white animate-pulse" />
        </button>
      )}

      {/* Chat Panel */}
      {open && (
        <div className="fixed bottom-0 right-0 md:bottom-6 md:right-6 z-[9999] w-full md:w-[380px] h-[70vh] md:h-[520px] bg-white md:rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 fade-in duration-300">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-5 py-3.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                <FiCpu size={16} />
              </div>
              <div>
                <h3 className="font-bold text-sm leading-tight">CollegeHours AI</h3>
                <p className="text-[10px] text-blue-200 font-medium">Ask me anything about your college data</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={clearChat} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors" title="Clear chat"><FiTrash2 size={14} /></button>
              <button onClick={() => setOpen(false)} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors" title="Close"><FiX size={16} /></button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 custom-scrollbar">
            {messages.length === 0 && (
              <div className="text-center py-6">
                <div className="w-12 h-12 rounded-full bg-blue-100 text-primary flex items-center justify-center mx-auto mb-3">
                  <FiCpu size={22} />
                </div>
                <p className="text-sm font-bold text-slate-700 mb-1">Hi, {userData.name?.split(' ')[0] || 'there'}! 👋</p>
                <p className="text-xs text-slate-500 mb-4">I can help you with your college data. Try these:</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {chips.map(chip => (
                    <button key={chip} onClick={() => sendMessage(chip)}
                      className="px-3 py-1.5 bg-white border border-blue-200 rounded-full text-xs font-semibold text-blue-700 hover:bg-blue-50 hover:border-blue-300 transition-colors shadow-sm">
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-primary flex items-center justify-center shrink-0 mr-2 mt-1">
                    <FiCpu size={11} />
                  </div>
                )}
                <div className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-primary text-white rounded-br-md'
                    : 'bg-white text-slate-800 border border-slate-200 rounded-bl-md shadow-sm'
                }`}>
                  {msg.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-blue-100 text-primary flex items-center justify-center shrink-0">
                  <FiCpu size={11} />
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                  <div className="flex gap-1.5">
                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form onSubmit={handleSubmit} className="p-3 border-t border-slate-200 bg-white flex items-center gap-2 shrink-0">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              disabled={loading}
              placeholder="Ask about attendance, fees, announcements..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:opacity-60 bg-slate-50"
            />
            <button type="submit" disabled={loading || !input.trim()}
              className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0 shadow-sm">
              <FiSend size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
