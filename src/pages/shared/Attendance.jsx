import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, getDocs, serverTimestamp, orderBy, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiPlus, FiPieChart, FiBarChart2, FiCalendar } from 'react-icons/fi';
import { clsx } from 'clsx';

const statusColors = {
  Pending: 'bg-amber-100 text-amber-800',
  Approved: 'bg-green-100 text-green-800',
  Rejected: 'bg-red-100 text-red-800'
};

const fmtDate = (d) => {
  if (!d) return 'N/A';
  const dt = typeof d === 'string' ? new Date(d) : d.toDate ? d.toDate() : new Date(d);
  return dt.toLocaleDateString('en-GB');
};

export default function Attendance() {
  const { userData } = useAuth();
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [studentUid, setStudentUid] = useState('');
  const [studentName, setStudentName] = useState('');
  const [subject, setSubject] = useState('Computer Networks');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('present');

  // Leave request state
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveFrom, setLeaveFrom] = useState('');
  const [leaveTo, setLeaveTo] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveNote, setLeaveNote] = useState('');
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [leaveLoading, setLeaveLoading] = useState(false);
  const [leaveSubmitting, setLeaveSubmitting] = useState(false);
  const [leaveMsg, setLeaveMsg] = useState('');

  const isAttendanceStaff = userData?.role === 'staff' && userData?.subRole === 'attendance_staff';
  const isStudent = userData?.role === 'student';
  const isFaculty = userData?.role === 'faculty';

  useEffect(() => {
    if (!userData) return;
    
    let q;
    if (isStudent) {
       q = query(collection(db, 'attendance'), where('studentUid', '==', userData.uid));
    } else {
       q = query(collection(db, 'attendance'), orderBy('date', 'desc'));
    }
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      if (isStudent) {
         data.sort((a, b) => {
            const dateA = a.date ? new Date(a.date) : 0;
            const dateB = b.date ? new Date(b.date) : 0;
            return dateB - dateA;
         });
      }
      setAttendance(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [userData, isStudent]);

  // Student leave requests — real-time listener
  useEffect(() => {
    if (!isStudent || !userData?.uid) return;
    setLeaveLoading(true);
    const q = query(collection(db, 'leaveRequests'), where('studentId', '==', userData.uid));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => {
        const da = a.createdAt ? (a.createdAt.toDate ? a.createdAt.toDate() : new Date(a.createdAt)) : 0;
        const db2 = b.createdAt ? (b.createdAt.toDate ? b.createdAt.toDate() : new Date(b.createdAt)) : 0;
        return db2 - da;
      });
      setLeaveRequests(data);
      setLeaveLoading(false);
    }, (err) => { console.error("Leave requests listener error:", err); setLeaveLoading(false); });
    return unsub;
  }, [isStudent, userData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'attendance'), {
        studentUid,
        studentName,
        subject,
        date,
        status,
        markedBy: userData.name,
        createdAt: serverTimestamp()
      });
      setShowForm(false);
      setStudentUid(''); setStudentName(''); setDate('');
    } catch (err) {
      console.error("Error creating attendance record:", err);
    }
  };

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    setLeaveSubmitting(true);
    setLeaveMsg('');
    try {
      // Find class advisor for the student's department
      let deptAttendanceInchargeId = null;
      let noAdvisor = false;
      if (userData.department) {
        const usersSnap = await getDocs(collection(db, 'users'));
        const advisor = usersSnap.docs.map(d => d.data()).find(
          u => u.role === 'faculty' && u.subRole === 'dept_attendance_incharge' && u.department === userData.department
        );
        if (advisor) {
          deptAttendanceInchargeId = advisor.uid;
        } else {
          noAdvisor = true;
        }
      }

      await addDoc(collection(db, 'leaveRequests'), {
        studentId: userData.uid,
        studentName: userData.name,
        studentEmail: userData.email,
        department: userData.department || null,
        fromDate: leaveFrom,
        toDate: leaveTo,
        reason: leaveReason,
        supportingNote: leaveNote || '',
        status: 'Pending',
        deptAttendanceInchargeId,
        createdAt: new Date()
      });

      setLeaveFrom(''); setLeaveTo(''); setLeaveReason(''); setLeaveNote('');
      setShowLeaveForm(false);
      if (noAdvisor) {
        setLeaveMsg('No class advisor assigned to your department yet. Your request will be visible to your HOD.');
      }
    } catch (err) {
      console.error("Error submitting leave request:", err);
      setLeaveMsg('Failed to submit leave request.');
    }
    setLeaveSubmitting(false);
  };

  // Student specific logic
  const studentRecords = attendance.filter(a => a.studentUid === userData?.uid);
  const uniqueSubjects = isStudent ? Array.from(new Set(studentRecords.map(a => a.subject))) : [];

  const getAttendanceStats = (subj) => {
     const subjRecords = studentRecords.filter(a => a.subject === subj);
     const total = subjRecords.length;
     const attended = subjRecords.filter(a => a.status === 'present' || a.status === 'late').length;
     const percentage = total === 0 ? 0 : Math.round((attended / total) * 100);
     
     let colorClass = 'text-green-600 bg-green-50 border-green-200';
     let progressColor = 'bg-green-500';
     if (percentage < 65) { colorClass = 'text-red-600 bg-red-50 border-red-200'; progressColor = 'bg-red-500'; }
     else if (percentage <= 75) { colorClass = 'text-amber-600 bg-amber-50 border-amber-200'; progressColor = 'bg-amber-500'; }
     
     return { total, attended, percentage, colorClass, progressColor };
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Attendance Register</h1>
          <p className="text-slate-500 mt-1">
             {isStudent ? 'Track your semester attendance.' : 'Manage and view student attendance logs.'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {isStudent && !showLeaveForm && (
            <button 
              onClick={() => setShowLeaveForm(true)}
              className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors shadow-sm"
            >
              <FiCalendar /> Request Leave
            </button>
          )}
          {isAttendanceStaff && !showForm && (
            <button 
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors shadow-sm"
            >
              <FiPlus /> Mark Attendance
            </button>
          )}
        </div>
      </div>

      {showForm && isAttendanceStaff && (
        <div className="card p-6 border-l-4 border-l-primary animate-in fade-in slide-in-from-top-4 bg-white shadow-sm">
          <h2 className="text-lg font-bold mb-4">New Entry</h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Student UID</label>
                <input type="text" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={studentUid} onChange={e => setStudentUid(e.target.value)} />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium mb-1">Student Name</label>
                <input type="text" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={studentName} onChange={e => setStudentName(e.target.value)} />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium mb-1">Subject</label>
                <input type="text" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={subject} onChange={e => setSubject(e.target.value)} />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium mb-1">Date</label>
                <input type="date" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={date} onChange={e => setDate(e.target.value)} />
              </div>
              <div className="lg:col-span-3">
                <label className="block text-sm font-medium mb-1">Status</label>
                <div className="flex gap-2 h-[42px]">
                   <button type="button" onClick={() => setStatus('present')} className={clsx("flex-1 rounded-lg border text-sm font-bold transition-colors", status === 'present' ? 'bg-green-100 border-green-300 text-green-800' : 'bg-white text-slate-600')}>Present</button>
                   <button type="button" onClick={() => setStatus('absent')} className={clsx("flex-1 rounded-lg border text-sm font-bold transition-colors", status === 'absent' ? 'bg-red-100 border-red-300 text-red-800' : 'bg-white text-slate-600')}>Absent</button>
                   <button type="button" onClick={() => setStatus('late')} className={clsx("flex-1 rounded-lg border text-sm font-bold transition-colors", status === 'late' ? 'bg-amber-100 border-amber-300 text-amber-800' : 'bg-white text-slate-600')}>Late</button>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-3">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-bold transition-colors">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-slate-800 transition-colors shadow">Save Record</button>
            </div>
          </form>
        </div>
      )}

      {/* Leave Request Form — Student Only */}
      {showLeaveForm && isStudent && (
        <div className="card p-6 border-l-4 border-l-amber-500 animate-in fade-in slide-in-from-top-4 bg-white shadow-sm">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><FiCalendar className="text-amber-600" /> Request Leave</h2>
          <form onSubmit={handleLeaveSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">From Date</label>
                <input type="date" required value={leaveFrom} onChange={e => setLeaveFrom(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-400 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">To Date</label>
                <input type="date" required value={leaveTo} onChange={e => setLeaveTo(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-400 outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Reason</label>
              <textarea required rows={2} value={leaveReason} onChange={e => setLeaveReason(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-400 outline-none resize-none" placeholder="Why do you need leave?" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Supporting Note <span className="text-slate-400">(optional)</span></label>
              <input type="text" value={leaveNote} onChange={e => setLeaveNote(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-400 outline-none" placeholder="Medical certificate ref, event name, etc." />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowLeaveForm(false)} className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium">Cancel</button>
              <button type="submit" disabled={leaveSubmitting} className="px-5 py-2 bg-amber-500 text-white rounded-lg text-sm font-bold hover:bg-amber-600 transition-colors disabled:opacity-70">
                {leaveSubmitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </form>
        </div>
      )}

      {leaveMsg && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3 text-sm text-amber-800 font-medium">{leaveMsg}</div>
      )}

      {isStudent && (
         <div className="space-y-4 animate-in fade-in">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2"><FiPieChart /> Your Attendance Summary</h2>
            {uniqueSubjects.length === 0 ? (
               <div className="card p-8 text-center text-slate-500 bg-white">No attendance tracked yet.</div>
            ) : (
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                 {uniqueSubjects.map(subj => {
                    const stats = getAttendanceStats(subj);
                    return (
                       <div key={subj} className={clsx("card p-6 border transition-all hover:-translate-y-1 hover:shadow-md", stats.colorClass)}>
                          <div className="flex items-center justify-between gap-4">
                             <div className="flex-1">
                               <h3 className="font-bold text-lg mb-1 leading-tight text-slate-900" title={subj}>{subj}</h3>
                               <div className="text-sm font-medium text-slate-600 tracking-wide mt-2">
                                  <span className="text-slate-900 font-bold">{stats.attended}</span> / {stats.total} Classes
                               </div>
                             </div>
                             <div className="relative w-[84px] h-[84px] shrink-0 flex items-center justify-center">
                                <svg className="w-full h-full transform -rotate-90 drop-shadow-sm">
                                  <circle cx="42" cy="42" r="34" fill="transparent" stroke="currentColor" strokeWidth="8" className="text-white/60" />
                                  <circle cx="42" cy="42" r="34" fill="transparent" stroke="currentColor" strokeWidth="8" 
                                          strokeDasharray={2 * Math.PI * 34} 
                                          strokeDashoffset={2 * Math.PI * 34 * (1 - stats.percentage / 100)} 
                                          className={stats.colorClass.split(' ')[0]} 
                                          strokeLinecap="round" 
                                          style={{ transition: 'stroke-dashoffset 1.5s cubic-bezier(0.4, 0, 0.2, 1)' }} />
                                </svg>
                                <div className={clsx("absolute font-black text-xl tracking-tighter", stats.colorClass.split(' ')[0])}>
                                   {stats.percentage}%
                                </div>
                             </div>
                          </div>
                       </div>
                    )
                 })}
               </div>
            )}
            
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 mt-8 pt-6 border-t"><FiBarChart2 /> Detailed Log</h2>
         </div>
      )}

      {/* Attendance Log Table */}
      <div className="card overflow-hidden bg-white shadow-sm border border-slate-200 animate-in fade-in">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-bold">Date</th>
                {!isStudent && <th className="px-6 py-4 font-bold">Student (UID)</th>}
                <th className="px-6 py-4 font-bold">Subject</th>
                <th className="px-6 py-4 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(isStudent ? studentRecords : attendance).length === 0 && (
                <tr><td colSpan={isStudent ? 3 : 4} className="p-8 text-center text-slate-500 italic">No attendance records found.</td></tr>
              )}
              {(isStudent ? studentRecords : attendance).map(atk => (
                <tr key={atk.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-900">{atk.date ? new Date(atk.date).toLocaleDateString('en-GB') : 'N/A'}</td>
                  {!isStudent && (
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900">{atk.studentName}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">{atk.studentUid}</div>
                    </td>
                  )}
                  <td className="px-6 py-4 font-medium text-slate-700">{atk.subject}</td>
                  <td className="px-6 py-4">
                    <span className={clsx(
                       "px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider",
                       atk.status === 'present' ? 'bg-green-100 text-green-800' : 
                       atk.status === 'absent' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                    )}>
                      {atk.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* My Leave Requests — Student Only */}
      {isStudent && (
        <div className="space-y-4 animate-in fade-in">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 pt-4 border-t"><FiCalendar /> My Leave Requests</h2>
          {leaveLoading ? (
            <div className="text-slate-500 animate-pulse">Loading leave requests...</div>
          ) : (
            <div className="card overflow-hidden border border-slate-200">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-5 py-3 font-bold">From</th>
                      <th className="px-5 py-3 font-bold">To</th>
                      <th className="px-5 py-3 font-bold">Reason</th>
                      <th className="px-5 py-3 font-bold">Status</th>
                      <th className="px-5 py-3 font-bold">Advisor Remark</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {leaveRequests.length === 0 && (
                      <tr><td colSpan="5" className="p-8 text-center text-slate-500 italic">No leave requests submitted yet.</td></tr>
                    )}
                    {leaveRequests.map(lr => (
                      <tr key={lr.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-5 py-3 font-medium">{fmtDate(lr.fromDate)}</td>
                        <td className="px-5 py-3 font-medium">{fmtDate(lr.toDate)}</td>
                        <td className="px-5 py-3 max-w-[200px] truncate" title={lr.reason}>{lr.reason}</td>
                        <td className="px-5 py-3">
                          <span className={clsx("px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider", statusColors[lr.status] || 'bg-slate-100 text-slate-600')}>
                            {lr.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-slate-500 italic text-xs">{lr.advisorRemark || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
