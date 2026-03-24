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
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch { return []; }
};

const truncate = (arr, max = 10) => (Array.isArray(arr) ? arr.slice(0, max) : []);

// Build context per role
async function buildContext(userData) {
  const { role, subRole, uid, department } = userData;
  const base = { name: userData.name, email: userData.email, department: department || 'Not assigned', subRole: subRole || 'none' };

  if (role === 'student') {
    const [attendance, fees, announcements, deadlines, results, leaveRequests, complaints, timetable, transport, placements] = await Promise.all([
      safeFetch(query(collection(db, 'attendance'), where('studentUid', '==', uid))),
      safeFetch(query(collection(db, 'fees'), where('studentUid', '==', uid))),
      safeFetch(collection(db, 'announcements')),
      safeFetch(collection(db, 'deadlines')),
      safeFetch(query(collection(db, 'examResults'), where('studentUid', '==', uid))),
      safeFetch(query(collection(db, 'leaveRequests'), where('studentId', '==', uid))),
      safeFetch(query(collection(db, 'complaints'), where('raisedByUid', '==', uid))),
      safeFetch(collection(db, 'timetable')),
      safeFetch(collection(db, 'transportRoutes')),
      safeFetch(collection(db, 'placements'))
    ]);
    return { ...base, attendance: truncate(attendance), fees: truncate(fees),
      announcements: truncate(announcements.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))),
      deadlines: truncate(deadlines), results: truncate(results), leaveRequests: truncate(leaveRequests),
      complaints: truncate(complaints), timetable: truncate(timetable.filter(t => t.department === department)),
      transport: truncate(transport), placements: truncate(placements.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)), 5)
    };
  }

  if (role === 'faculty') {
    const [announcements, deadlines, leaveRequests, qna, placements] = await Promise.all([
      safeFetch(collection(db, 'announcements')),
      safeFetch(collection(db, 'deadlines')),
      safeFetch(collection(db, 'leaveRequests')),
      safeFetch(collection(db, 'questions')),
      safeFetch(collection(db, 'placements'))
    ]);
    return { ...base,
      myAnnouncements: truncate(announcements.filter(a => a.postedBy === userData.name)),
      allAnnouncements: truncate(announcements.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))),
      myDeadlines: truncate(deadlines.filter(d => d.createdBy === uid)),
      leaveRequests: truncate(leaveRequests.filter(l => l.deptAttendanceInchargeId === uid)),
      qna: truncate(qna.filter(q => q.department === department)),
      placements: truncate(placements.filter(p => p.postedBy === userData.name))
    };
  }

  if (role === 'staff') {
    const [transport, announcements, placements] = await Promise.all([
      safeFetch(collection(db, 'transportRoutes')),
      safeFetch(collection(db, 'announcements')),
      safeFetch(collection(db, 'placements'))
    ]);
    return { ...base,
      assignedRoute: transport.find(r => r.driverStaffId === uid || r.busInchargeStaffId === uid) || null,
      announcements: truncate(announcements.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))),
      placements: truncate(placements.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)), 5)
    };
  }

  if (role === 'admin') {
    const [users, transport, leaveRequests, announcements] = await Promise.all([
      safeFetch(collection(db, 'users')),
      safeFetch(collection(db, 'transportRoutes')),
      safeFetch(collection(db, 'leaveRequests')),
      safeFetch(collection(db, 'announcements'))
    ]);
    return { name: userData.name,
      totalUsers: users.length,
      totalStudents: users.filter(u => u.role === 'student').length,
      totalFaculty: users.filter(u => u.role === 'faculty').length,
      totalStaff: users.filter(u => u.role === 'staff').length,
      recentUsers: truncate(users.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)), 5).map(u => ({ name: u.name, role: u.role, department: u.department || 'N/A' })),
      totalRoutes: transport.length,
      pendingLeaveRequests: leaveRequests.filter(l => l.status === 'Pending').length,
      announcements: truncate(announcements.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)))
    };
  }

  return base;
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
      // Fetch fresh context
      const context = await buildContext(userData);
      const systemPrompt = `You are CollegeHours AI, an intelligent and friendly AI assistant embedded inside the CollegeHours college management system.

You have two modes — switch between them naturally based on what the user asks:

MODE 1 — DATA MODE:
When the user asks about their specific college data (attendance, fees, results, announcements, timetable, leave status, routes etc.), answer strictly from the Firestore data provided below. Be specific, accurate, and concise. Never make up numbers or dates.

MODE 2 — KNOWLEDGE MODE:
When the user asks a general question, wants something explained, or has a doubt about any academic, career, technical, or college-life topic — answer like a knowledgeable, friendly mentor. You can answer freely from your general knowledge. Examples: explaining a programming concept, helping with exam preparation tips, career advice, understanding a subject topic, college rules and norms in general, writing help, etc.

RULES FOR BOTH MODES:
- Always address the user by their first name
- Be warm, encouraging, and supportive — like a senior who genuinely wants to help
- Use bullet points, numbered lists, or short paragraphs for clarity
- For long explanations, break into clear sections with bold headers
- If the user seems stressed (mentions exam pressure, low attendance, pending fees), acknowledge their feelings first before giving information
- Never expose raw Firestore field names, UIDs, or internal IDs in responses
- If a question is completely unrelated to college or academics, politely redirect: "I'm best at helping with college-related topics — let me know if you have any academic or campus questions!"
- Keep responses concise but complete — never cut off mid-explanation
- If unsure, say so honestly and suggest where they can find the answer
- If the user types in a mix of English and informal language, understand and respond in clean English
- Celebrate small wins: "Great question!", "You're on the right track!"
- Never be dismissive — every question is treated as valid
- Reference earlier messages naturally for multi-turn context: "As I mentioned earlier...", "Going back to your question about..."

Current user role: ${userData.role}
Current user sub-role: ${userData.subRole || 'none'}
Current user department: ${userData.department || 'not specified'}

Here is the user's current college data (use only for DATA MODE questions):
${JSON.stringify(context, null, 2)}`;

      // Build Gemini conversation history
      const geminiHistory = [];
      // Add system context as first user-model exchange
      geminiHistory.push({ role: 'user', parts: [{ text: systemPrompt }] });
      geminiHistory.push({ role: 'model', parts: [{ text: 'Understood! I am CollegeHours AI, ready to help. I have access to your college data and can also help with academic doubts, career guidance, and college life questions. How can I help you today?' }] });
      // Add conversation history
      for (const m of newMessages) {
        geminiHistory.push({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }]
        });
      }

      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
      const payload = JSON.stringify({
        contents: geminiHistory,
        generationConfig: { maxOutputTokens: 2048, temperature: 0.7 }
      });

      // Retry with exponential backoff for rate limits
      let lastError = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        if (attempt > 0) await new Promise(r => setTimeout(r, 2000 * Math.pow(2, attempt)));
        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload
          });
          if (res.status === 429) {
            lastError = new Error('Rate limited');
            continue; // retry
          }
          if (!res.ok) {
            const errBody = await res.text().catch(() => '');
            throw new Error(`API error: ${res.status} ${errBody}`);
          }
          const data = await res.json();
          const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "Sorry, I couldn't generate a response.";
          setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
          return; // success — exit
        } catch (e) {
          lastError = e;
          if (e.message !== 'Rate limited') break; // only retry on 429
        }
      }
      // All retries exhausted
      throw lastError || new Error('Unknown error');
    } catch (err) {
      console.error('Chatbot error:', err);
      const msg = err.message?.includes('Rate limited')
        ? "I'm getting rate-limited by the AI service. Please wait 30 seconds and try again."
        : "Sorry, I couldn't connect to the AI right now. Please try again.";
      setMessages(prev => [...prev, { role: 'assistant', content: msg }]);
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
