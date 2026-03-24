import React, { useState, useEffect, useCallback } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, query, where, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiGrid, FiUsers, FiBell, FiPlus, FiTrash2, FiCalendar, FiCheck, FiX } from 'react-icons/fi';
import { clsx } from 'clsx';

const statusColors = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200'
};

const fmtDate = (d) => {
  if (!d) return 'N/A';
  const dt = typeof d === 'string' ? new Date(d) : d.toDate ? d.toDate() : new Date(d);
  return dt.toLocaleDateString('en-GB');
};

export default function DepartmentOverview() {
  const { userData } = useAuth();
  const isHod = userData?.subRole === 'hod';
  const hodDept = userData?.department;

  const [notices, setNotices] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);

  // Unassigned leave requests for HOD
  const [unassignedLeaves, setUnassignedLeaves] = useState([]);
  const [rejectId, setRejectId] = useState(null);
  const [remark, setRemark] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [noticesSnap, usersSnap] = await Promise.all([
        getDocs(collection(db, 'dept_notices')),
        getDocs(collection(db, 'users'))
      ]);
      setNotices(noticesSnap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
      const allUsers = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      // HOD sees only their department's faculty and students
      if (isHod && hodDept) {
        setUsers(allUsers.filter(u => (u.role === 'faculty' || u.role === 'student') && u.department === hodDept));
      } else {
        setUsers(allUsers.filter(u => u.role === 'faculty' || u.role === 'student'));
      }
    } catch (err) { console.error("Department fetch error:", err); }
    setLoading(false);
  }, [isHod, hodDept]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Real-time listener for unassigned leave requests (HOD only)
  useEffect(() => {
    if (!isHod || !hodDept) return;
    const q = query(collection(db, 'leaveRequests'), where('deptAttendanceInchargeId', '==', null));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        .filter(r => r.department === hodDept)
        .sort((a, b) => {
          const da = a.createdAt ? (a.createdAt.toDate ? a.createdAt.toDate() : new Date(a.createdAt)) : 0;
          const db2 = b.createdAt ? (b.createdAt.toDate ? b.createdAt.toDate() : new Date(b.createdAt)) : 0;
          return db2 - da;
        });
      setUnassignedLeaves(data);
    }, (err) => console.error("HOD leave requests error:", err));
    return unsub;
  }, [isHod, hodDept]);

  const handlePost = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'dept_notices'), {
        content: notice,
        postedBy: userData.name,
        createdAt: new Date().toISOString()
      });
      setNotice('');
      setShowForm(false);
      fetchData();
    } catch (err) { console.error(err); }
  };

  const handleApprove = async (id) => {
    try {
      await updateDoc(doc(db, 'leaveRequests', id), {
        status: 'Approved', advisorRemark: '', reviewedAt: new Date().toISOString()
      });
    } catch (err) { console.error(err); }
  };

  const handleReject = async (id) => {
    try {
      await updateDoc(doc(db, 'leaveRequests', id), {
        status: 'Rejected', advisorRemark: remark, reviewedAt: new Date().toISOString()
      });
      setRejectId(null);
      setRemark('');
    } catch (err) { console.error(err); }
  };

  const faculty = users.filter(u => u.role === 'faculty');
  const students = users.filter(u => u.role === 'student');

  if (loading) return <div className="p-8 text-slate-500 animate-pulse">Loading department overview...</div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <FiGrid className="text-primary" />
            Department Overview
          </h1>
          <p className="text-slate-500 mt-2 font-medium">
            {isHod && hodDept ? `${hodDept} Department Records` : 'Platform-wide faculty and student records'}
          </p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-5 py-2.5 rounded-xl text-[14px] font-bold shadow-md shadow-primary/20 transition-all">
          <FiPlus size={18} /> Post Notice
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="card p-6 flex items-center justify-between group cursor-default">
          <div>
            <p className="text-slate-500 text-[11px] font-black uppercase tracking-widest mb-1.5">Faculty Members</p>
            <h3 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">{faculty.length}</h3>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
            <FiUsers size={26} />
          </div>
        </div>
        <div className="card p-6 flex items-center justify-between group cursor-default">
          <div>
            <p className="text-slate-500 text-[11px] font-black uppercase tracking-widest mb-1.5">Students</p>
            <h3 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">{students.length}</h3>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
            <FiUsers size={26} />
          </div>
        </div>
      </div>

      {/* Post Notice Form */}
      {showForm && (
        <div className="card p-6 border-2 border-primary/20 bg-indigo-50/30 animate-in fade-in slide-in-from-top-4 shadow-lg shadow-indigo-100/50">
          <h2 className="text-lg font-bold text-slate-900 mb-4 tracking-tight">Post Department Notice</h2>
          <form onSubmit={handlePost} className="space-y-4">
            <textarea required rows={3} value={notice} onChange={e => setNotice(e.target.value)} 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/40 focus:border-primary outline-none resize-none shadow-sm text-sm bg-white" 
              placeholder="Type your official notice here..." />
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl text-[14px] font-bold transition-all">Cancel</button>
              <button type="submit" className="px-5 py-2.5 bg-primary text-white rounded-xl text-[14px] font-bold shadow-md hover:bg-primary-hover transition-all">Post Notice</button>
            </div>
          </form>
        </div>
      )}

      {/* HOD — Unassigned Leave Requests */}
      {isHod && unassignedLeaves.length > 0 && (
        <div className="card overflow-hidden border-2 border-amber-200/50 shadow-md shadow-amber-100/30">
          <div className="px-6 py-5 border-b border-card-border bg-amber-50/50 flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-lg text-amber-700">
              <FiCalendar size={18} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 tracking-tight">Unassigned Leave Requests</h2>
              <p className="text-[12px] text-amber-700 font-medium">{unassignedLeaves.length} pending • Requires HOD approval</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-white text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4 text-[12px] font-bold uppercase tracking-wider">Student</th>
                  <th className="px-6 py-4 text-[12px] font-bold uppercase tracking-wider">Duration</th>
                  <th className="px-6 py-4 text-[12px] font-bold uppercase tracking-wider">Reason</th>
                  <th className="px-6 py-4 text-[12px] font-bold uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-[12px] font-bold uppercase tracking-wider text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {unassignedLeaves.map(req => (
                  <tr key={req.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900">{req.studentName}</p>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5">{req.studentEmail}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-700">{fmtDate(req.fromDate)}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">to {fmtDate(req.toDate)}</p>
                    </td>
                    <td className="px-6 py-4 max-w-[200px] truncate text-slate-600" title={req.reason}>{req.reason}</td>
                    <td className="px-6 py-4">
                      <span className={clsx("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border", statusColors[req.status])}>
                        {req.status}
                      </span>
                      {req.advisorRemark && <p className="text-[10px] text-slate-500 mt-1 italic leading-tight">"{req.advisorRemark}"</p>}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {req.status === 'Pending' ? (
                        <div className="flex items-center gap-2 justify-end">
                          {rejectId === req.id ? (
                            <div className="flex items-center gap-2">
                              <input value={remark} onChange={e => setRemark(e.target.value)} placeholder="Reason for rejection..."
                                className="w-32 px-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-red-100 focus:border-red-400 bg-white" />
                              <button onClick={() => handleReject(req.id)} className="p-1.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors shadow-sm"><FiX size={14} /></button>
                              <button onClick={() => { setRejectId(null); setRemark(''); }} className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 ml-1">Cancel</button>
                            </div>
                          ) : (
                            <>
                              <button onClick={() => handleApprove(req.id)} className="flex items-center justify-center w-8 h-8 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-xl hover:bg-emerald-100 hover:scale-105 transition-all shadow-sm" title="Approve"><FiCheck size={16} /></button>
                              <button onClick={() => setRejectId(req.id)} className="flex items-center justify-center w-8 h-8 bg-rose-50 text-rose-600 border border-rose-200 rounded-xl hover:bg-rose-100 hover:scale-105 transition-all shadow-sm" title="Reject"><FiX size={16} /></button>
                            </>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider bg-slate-100 px-3 py-1 rounded-lg">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Faculty and Notices Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Notices */}
        <div className="card overflow-hidden flex flex-col h-[500px]">
          <div className="px-6 py-5 border-b border-slate-100 bg-white flex items-center gap-3 shrink-0">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <FiBell size={18} />
            </div>
            <h2 className="font-bold text-slate-900 tracking-tight">Notice Board</h2>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-50/30">
            {notices.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <FiBell size={32} className="mb-3 opacity-20" />
                <p className="font-medium text-sm">No notices posted yet.</p>
              </div>
            )}
            <ul className="divide-y divide-slate-100">
              {notices.map(n => (
                <li key={n.id} className="px-6 py-4 flex items-start gap-4 hover:bg-white transition-colors group">
                  <div className="flex-1">
                    <p className="text-slate-800 text-[14px] leading-relaxed">{n.content}</p>
                    <p className="text-[11px] text-slate-400 mt-2 font-medium">By {n.postedBy} • {new Date(n.createdAt).toLocaleDateString()} {new Date(n.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                  </div>
                  <button onClick={async () => { await deleteDoc(doc(db, 'dept_notices', n.id)); fetchData(); }} 
                    className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100">
                    <FiTrash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Faculty Members */}
        <div className="card overflow-hidden flex flex-col h-[500px]">
          <div className="px-6 py-5 border-b border-slate-100 bg-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                <FiUsers size={18} />
              </div>
              <h2 className="font-bold text-slate-900 tracking-tight">Faculty Roster</h2>
            </div>
            <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs font-bold">{faculty.length}</span>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-50/30">
            {faculty.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <FiUsers size={32} className="mb-3 opacity-20" />
                <p className="font-medium text-sm">No faculty assigned.</p>
              </div>
            )}
            <ul className="divide-y divide-slate-100">
              {faculty.map(f => (
                <li key={f.id} className="px-6 py-4 flex items-center gap-4 hover:bg-white transition-colors">
                  <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-sm font-bold shadow-sm border border-indigo-200/50 shrink-0">
                    {(f.name || 'F')[0].toUpperCase()}
                  </div>
                  <div className="overflow-hidden">
                    <p className="font-bold text-slate-900 text-sm truncate">{f.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-[12px] text-slate-500 truncate">{f.email}</p>
                      {f.subRole && (
                        <span className="bg-amber-50 text-amber-700 border border-amber-200/60 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider shrink-0">
                          {f.subRole.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
