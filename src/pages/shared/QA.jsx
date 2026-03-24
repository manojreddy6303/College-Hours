import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiPlus, FiMessageSquare, FiCheckCircle, FiClock, FiSend, FiSearch, FiFilter } from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';
import { clsx } from 'clsx';

export default function QA() {
  const { userData } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('All'); // 'All', 'Unanswered', 'Answered'
  const [subjectFilter, setSubjectFilter] = useState('All');
  
  const [newQuestion, setNewQuestion] = useState('');
  const [subject, setSubject] = useState('');
  const [answerTexts, setAnswerTexts] = useState({});

  const isFaculty = userData && userData.role === 'faculty';
  const isStudent = userData && userData.role === 'student';

  useEffect(() => {
    const q = query(collection(db, 'questions'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setQuestions(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!newQuestion.trim() || !subject.trim()) return;
    try {
      await addDoc(collection(db, 'questions'), {
        questionText: newQuestion,
        subject,
        askedBy: userData.name,
        askedByUid: userData.uid,
        isAnswered: false,
        createdAt: serverTimestamp()
      });
      setNewQuestion('');
      setSubject('');
    } catch (err) {
      console.error("Error adding question:", err);
    }
  };

  const handleAnswer = async (questionId) => {
    const answer = answerTexts[questionId];
    if (!answer || !answer.trim()) return;
    
    try {
      await updateDoc(doc(db, 'questions', questionId), {
        isAnswered: true,
        answer,
        answeredBy: userData.name,
        answeredAt: serverTimestamp()
      });
      setAnswerTexts({ ...answerTexts, [questionId]: '' });
    } catch (err) {
      console.error("Error answering question:", err);
    }
  };

  const uniqueSubjects = ['All', ...new Set(questions.map(q => q.subject))];

  const filteredQuestions = questions.filter(q => {
    if (statusFilter === 'Answered' && !q.isAnswered) return false;
    if (statusFilter === 'Unanswered' && q.isAnswered) return false;
    if (subjectFilter !== 'All' && q.subject !== subjectFilter) return false;
    return true;
  });

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="pb-4 border-b border-card-border flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Q&A Board</h1>
          <p className="text-slate-500 mt-1">Get answers directly from the faculty.</p>
        </div>
      </div>

      {/* Only students can post questions */}
      {isStudent && (
        <div className="card p-5 bg-white mb-8 border-l-4 border-l-primary shadow-sm">
          <h2 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
            <FiMessageSquare className="text-primary" /> Ask a Question
          </h2>
          <form onSubmit={handleAsk} className="flex flex-col gap-3">
            <input 
              type="text" 
              placeholder="Subject or Topic (e.g., Mathematics, General)" 
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none text-sm"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
            <textarea 
              rows="2" 
              placeholder="Type your question here..." 
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none"
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              required
            ></textarea>
            <div className="flex justify-end">
              <button type="submit" className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                <FiSend /> Submit Question
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="bg-slate-50 p-4 rounded-xl border border-card-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        
        <div className="flex items-center gap-2 bg-white rounded-lg p-1 border border-slate-200 shadow-sm w-fit">
          {['All', 'Unanswered', 'Answered'].map(status => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={clsx(
                "px-4 py-1.5 rounded-md text-sm font-medium transition-colors",
                statusFilter === status ? "bg-slate-800 text-white shadow" : "text-slate-600 hover:bg-slate-100"
              )}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <FiFilter className="text-slate-400" />
          <select 
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="bg-white border border-slate-300 text-slate-700 text-sm rounded-lg focus:ring-primary focus:border-primary block p-2 outline-none"
          >
            {uniqueSubjects.map(sub => (
              <option key={sub} value={sub}>{sub}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredQuestions.length === 0 && (
          <div className="text-slate-500 p-8 text-center card bg-white">No questions found matching your filters.</div>
        )}
        
        {filteredQuestions.map(q => (
          <div key={q.id} className="card overflow-hidden">
            <div className="p-5 bg-white">
              <div className="flex justify-between items-start gap-3 mb-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-lg text-xs font-bold tracking-wide">
                    {q.subject}
                  </span>
                  
                  {q.isAnswered ? (
                     <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold tracking-wide">
                       Answered
                     </span>
                  ) : (
                     <span className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-bold tracking-wide">
                       Unanswered
                     </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 text-right whitespace-nowrap">
                   {q.createdAt?.toDate ? formatDistanceToNow(q.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
                </div>
              </div>
              
              <p className="font-medium text-slate-900 mt-3 text-lg">{q.questionText}</p>
              <div className="text-sm text-slate-500 mt-2">
                Asked by <span className="font-medium text-slate-700">{q.askedBy}</span>
              </div>
            </div>
            
            {q.isAnswered ? (
              <div className="p-5 bg-emerald-50/30 border-t border-emerald-100">
                <div className="flex items-start gap-3">
                  <div className="bg-emerald-100 text-emerald-600 p-1.5 rounded-full shrink-0 mt-0.5">
                    <FiCheckCircle size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-1">
                       Faculty Response
                    </h4>
                    <p className="text-[15px] text-slate-800 font-medium whitespace-pre-wrap leading-relaxed">{q.answer}</p>
                    <p className="text-xs text-slate-500 mt-2 font-medium">Answered by Professor {q.answeredBy}</p>
                  </div>
                </div>
              </div>
            ) : isFaculty ? (
              <div className="p-4 bg-slate-50 border-t border-card-border flex flex-col gap-3">
                <textarea
                  className="w-full text-sm px-3 py-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-primary shadow-sm"
                  placeholder="Provide an official answer here..."
                  rows="3"
                  value={answerTexts[q.id] || ''}
                  onChange={(e) => setAnswerTexts({...answerTexts, [q.id]: e.target.value})}
                ></textarea>
                <div className="flex justify-end">
                   <button 
                     onClick={() => handleAnswer(q.id)}
                     className="bg-primary text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm"
                   >
                     Post Answer
                   </button>
                </div>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
