import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, updateDoc, doc, deleteDoc, serverTimestamp, where, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiPlus, FiAward, FiEdit2, FiTrash2, FiTrendingUp, FiBarChart2 } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { formatDistanceToNow } from 'date-fns';
import { clsx } from 'clsx';

export default function Results() {
  const { userData } = useAuth();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  const [studentUid, setStudentUid] = useState('');
  const [studentName, setStudentName] = useState('');
  const [subject, setSubject] = useState('');
  const [examType, setExamType] = useState('Midterm');
  const [marksObtained, setMarksObtained] = useState('');
  const [totalMarks, setTotalMarks] = useState('');
  const [grade, setGrade] = useState('A');

  const isExamStaff = userData?.role === 'staff' && userData?.subRole === 'exam_staff';
  const isStudent = userData?.role === 'student';

  useEffect(() => {
    if (!userData) return;
    
    let q;
    if (isStudent) {
      q = query(collection(db, 'examResults'), where('studentUid', '==', userData.uid));
    } else {
      q = query(collection(db, 'examResults'), orderBy('createdAt', 'desc'));
    }
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Manual sort for student to bypass index requirement
      if (isStudent) {
        data.sort((a, b) => {
          const timeA = a.createdAt?.seconds || 0;
          const timeB = b.createdAt?.seconds || 0;
          return timeB - timeA;
        });
      }

      setResults(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [userData, isStudent]);

  const openForm = (res = null) => {
     if (res) {
       setEditingId(res.id);
       setStudentUid(res.studentUid);
       setStudentName(res.studentName);
       setSubject(res.subject);
       setExamType(res.examType);
       setMarksObtained(res.marksObtained.toString());
       setTotalMarks(res.totalMarks.toString());
       setGrade(res.grade);
     } else {
       setEditingId(null);
       setStudentUid(''); setStudentName(''); setSubject(''); setExamType('Midterm'); setMarksObtained(''); setTotalMarks(''); setGrade('A');
     }
     setShowForm(true);
  };

  const closeForm = () => {
      setShowForm(false);
      setEditingId(null);
  }

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
         await updateDoc(doc(db, 'examResults', editingId), {
            studentUid, studentName, subject, examType,
            marksObtained: Number(marksObtained), totalMarks: Number(totalMarks), grade,
            updatedBy: userData.name, updatedAt: serverTimestamp()
         });
      } else {
         await addDoc(collection(db, 'examResults'), {
            studentUid, studentName, subject, examType,
            marksObtained: Number(marksObtained), totalMarks: Number(totalMarks), grade,
            uploadedBy: userData.name, createdAt: serverTimestamp()
         });
      }
      closeForm();
    } catch (err) {
      console.error("Error saving result record:", err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Permanently delete this exam result?")) {
      await deleteDoc(doc(db, 'examResults', id));
    }
  };

  const getGradeClass = (g) => {
    if (['A+', 'A', 'O', 'S'].includes(g)) return 'bg-green-100 text-green-800 border-green-200';
    if (['B+', 'B', 'E'].includes(g)) return 'bg-blue-100 text-blue-800 border-blue-200';
    if (['C', 'D'].includes(g)) return 'bg-amber-100 text-amber-800 border-amber-200';
    if (['F'].includes(g)) return 'bg-red-100 text-red-800 border-red-200';
    return 'bg-slate-100 text-slate-800 border-slate-200';
  };

  // Compute Class Averages for non-students
  const getSubjectAverages = () => {
    if (isStudent) return [];
    const subjectsMap = {};
    results.forEach(r => {
      if (!subjectsMap[r.subject]) subjectsMap[r.subject] = { totalPercentage: 0, count: 0 };
      const pct = (r.marksObtained / r.totalMarks) * 100;
      subjectsMap[r.subject].totalPercentage += pct;
      subjectsMap[r.subject].count += 1;
    });
    
    return Object.keys(subjectsMap).map(subj => ({
       subject: subj,
       average: (subjectsMap[subj].totalPercentage / subjectsMap[subj].count).toFixed(1)
    }));
  };

  const classAverages = getSubjectAverages();

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border flex-wrap gap-4">
        <div>
           <h1 className="text-2xl font-bold text-slate-900">Exam Results</h1>
           <p className="text-slate-500 mt-1">{isStudent ? 'Your academic progress.' : 'Manage and view student scores.'}</p>
        </div>
        {isExamStaff && !showForm && (
          <button 
            onClick={() => openForm()}
            className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors shadow-sm"
          >
            <FiPlus /> Upload Result
          </button>
        )}
      </div>

      {!isStudent && classAverages.length > 0 && (
         <div className="card p-5 bg-white border border-slate-200 shadow-sm animate-in fade-in mb-6 text-slate-800">
            <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2"><FiTrendingUp /> Class Averages</h2>
            <div className="flex flex-wrap gap-3">
               {classAverages.map(avg => (
                  <div key={avg.subject} className="bg-slate-50 border border-slate-200 px-4 py-2 rounded-lg flex items-center gap-3">
                     <span className="font-semibold">{avg.subject}</span>
                     <span className={clsx("font-black text-lg", avg.average >= 75 ? "text-green-600" : avg.average < 50 ? "text-red-600" : "text-amber-600")}>{avg.average}%</span>
                  </div>
               ))}
            </div>
         </div>
      )}

      {isStudent && results.length > 0 && (
          <div className="card p-6 bg-white border border-slate-200 shadow-sm animate-in fade-in mb-6">
             <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-5 flex items-center gap-2"><FiBarChart2 /> Performance Analytics</h2>
             <div className="w-full h-64">
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={results} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                   <XAxis dataKey="subject" tick={{fontSize: 11, fontWeight: 600, fill: '#64748b'}} interval={0} tickFormatter={(val) => val.length > 12 ? val.substring(0, 12) + '...' : val} angle={-25} textAnchor="end" />
                   <YAxis tick={{fontSize: 11, fill: '#64748b'}} />
                   <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                   <Bar dataKey="marksObtained" name="Marks Obtained" fill="#2563eb" radius={[4, 4, 0, 0]}>
                      {results.map((entry, index) => {
                         const pct = (entry.marksObtained / entry.totalMarks) * 100;
                         let color = '#3b82f6';
                         if (pct >= 80) color = '#22c55e';
                         else if (pct < 50) color = '#ef4444';
                         else if (pct < 70) color = '#f59e0b';
                         return <Cell key={`cell-${index}`} fill={color} />;
                      })}
                   </Bar>
                 </BarChart>
               </ResponsiveContainer>
             </div>
          </div>
      )}

      {showForm && isExamStaff && (
        <div className="card p-6 border-l-4 border-l-primary animate-in fade-in slide-in-from-top-4 shadow-sm bg-white">
           <h2 className="text-lg font-bold mb-5 text-slate-800 border-b pb-2">{editingId ? 'Edit Result Record' : 'Upload New Result'}</h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium mb-1">Student Name</label>
                <input type="text" required placeholder="Full Name" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={studentName} onChange={e => setStudentName(e.target.value)} />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium mb-1">Student UID</label>
                <input type="text" required placeholder="Unique ID" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={studentUid} onChange={e => setStudentUid(e.target.value)} />
              </div>
              
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium mb-1">Subject</label>
                <input type="text" required placeholder="e.g. Physics" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={subject} onChange={e => setSubject(e.target.value)} />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium mb-1">Exam Type</label>
                <input type="text" required placeholder="e.g. Midterm 1, Final" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={examType} onChange={e => setExamType(e.target.value)} />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Marks Obtained</label>
                <input type="number" required min="0" step="0.5" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={marksObtained} onChange={e => setMarksObtained(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Total Maximum Marks</label>
                <input type="number" required min="1" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={totalMarks} onChange={e => setTotalMarks(e.target.value)} />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium mb-1">Result Grade (Letter)</label>
                <input type="text" required placeholder="e.g. A+, B, F" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none uppercase" value={grade} onChange={e => setGrade(e.target.value.toUpperCase())} />
              </div>
            </div>
            
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 mt-2">
              <button type="button" onClick={closeForm} className="px-5 py-2 text-slate-600 border border-slate-300 hover:bg-slate-50 rounded-lg text-sm font-bold transition-colors">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-slate-800 transition-colors shadow">Save Result</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {results.length === 0 && (
          <div className="p-12 text-center text-slate-500 card col-span-full border-dashed bg-slate-50">No exam results published yet.</div>
        )}
        {results.map(res => {
          const marks = Number(res.marksObtained) || 0;
          const total = Number(res.totalMarks) || 100;
          const percentage = Math.round((marks / total) * 100);
          
          let progressColor = 'bg-primary';
          if (percentage >= 80) progressColor = 'bg-green-500';
          else if (percentage < 50) progressColor = 'bg-red-500';
          else if (percentage < 70) progressColor = 'bg-amber-500';

          return (
          <div key={res.id} className="card p-6 relative overflow-hidden bg-white shadow-sm border border-slate-200 hover:shadow-md transition-shadow group">
            <div className="absolute top-0 right-0 p-4 opacity-[0.03] pointer-events-none transform translate-x-4 -translate-y-4">
              <FiAward size={120} />
            </div>
            
            {/* Staff Controls */}
            {isExamStaff && (
               <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white border rounded-lg shadow-sm">
                 <button onClick={() => openForm(res)} className="p-1.5 text-slate-500 hover:text-blue-600 bg-slate-50 hover:bg-blue-50 transition-colors"><FiEdit2 size={14}/></button>
                 <div className="w-px bg-slate-200"></div>
                 <button onClick={() => handleDelete(res.id)} className="p-1.5 text-slate-500 hover:text-red-600 bg-slate-50 hover:bg-red-50 transition-colors"><FiTrash2 size={14}/></button>
               </div>
            )}

            <div className="flex items-start justify-between relative z-10">
              <div className="w-full">
                {!isStudent && (
                  <div className="text-xs font-bold text-slate-500 mb-2 truncate max-w-[80%] uppercase tracking-wider">{res.studentName} <span className="font-mono bg-slate-100 px-1 py-0.5 rounded ml-1 lowercase text-[10px]">{res.studentUid}</span></div>
                )}
                
                <div className="flex justify-between items-start mb-1">
                   <h3 className="text-xl font-bold text-slate-900 truncate">{res.subject}</h3>
                   <span className={clsx("px-3 py-1 rounded-md text-sm font-black border", getGradeClass(res.grade))}>
                     Grade {res.grade}
                   </span>
                </div>
                <p className="text-sm font-semibold text-slate-500 tracking-wide uppercase">{res.examType}</p>
                
                <div className="mt-5">
                  <div className="flex justify-between items-end mb-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Score</span>
                    <div className="text-2xl font-black text-slate-800 leading-none">
                      {res.marksObtained} <span className="text-base text-slate-400 font-bold">/ {res.totalMarks}</span>
                    </div>
                  </div>
                  
                  {isStudent && (
                     <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200 shadow-inner mt-3">
                        <div className={clsx("h-full rounded-full transition-all duration-1000", progressColor)} style={{width: `${percentage}%`}}></div>
                     </div>
                  )}
                  {isStudent && (
                     <div className="mt-2 text-right text-[10px] font-bold text-slate-500 uppercase tracking-widest">{percentage}% Achieved</div>
                  )}
                </div>
                
                <div className="mt-4 pt-4 border-t border-slate-100 text-[10px] text-slate-400 font-medium">
                   Published {res.createdAt?.toDate ? formatDistanceToNow(res.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
                </div>
              </div>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
}
