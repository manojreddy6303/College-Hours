import React, { useState, useEffect, useCallback } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, query, where, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiGrid, FiUsers, FiBell, FiPlus, FiTrash2, FiCalendar, FiCheck, FiX } from 'react-icons/fi';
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

  if (loading) return <div className="p-8 text-slate-500">Loading department overview...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><FiGrid className="text-primary" /> Department Overview</h1>
          <p className="text-slate-500 mt-1">
            {isHod && hodDept ? `${hodDept} — Faculty and student records.` : 'Department-wide announcements and records.'}
          </p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium">
          <FiPlus /> Post Notice
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="card p-5 border-l-4 border-l-green-500 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center"><FiUsers size={22} className="text-green-600" /></div>
          <div>
            <p className="text-slate-500 text-sm font-semibold">Faculty</p>
            <h3 className="text-3xl font-black text-slate-900">{faculty.length}</h3>
          </div>
        </div>
        <div className="card p-5 border-l-4 border-l-primary flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center"><FiUsers size={22} className="text-primary" /></div>
          <div>
            <p className="text-slate-500 text-sm font-semibold">Students</p>
            <h3 className="text-3xl font-black text-slate-900">{students.length}</h3>
          </div>
        </div>
      </div>

      {/* Post Notice Form */}
      {showForm && (
        <div className="card p-6 border-l-4 border-l-primary">
          <h2 className="text-lg font-bold mb-4">Post Department Notice</h2>
          <form onSubmit={handlePost} className="space-y-4">
            <textarea required rows={3} value={notice} onChange={e => setNotice(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none resize-none" placeholder="Write your department notice..." />
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-blue-700">Post</button>
            </div>
          </form>
        </div>
      )}

      {/* HOD — Unassigned Leave Requests */}
      {isHod && unassignedLeaves.length > 0 && (
        <div className="card overflow-hidden border-l-4 border-l-amber-500">
          <div className="px-6 py-4 border-b border-card-border bg-amber-50 flex items-center gap-2">
            <FiCalendar className="text-amber-600" />
            <h2 className="font-bold text-amber-800">Unassigned Leave Requests ({unassignedLeaves.length})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-bold">Student</th>
                  <th className="px-5 py-3 font-bold">From</th>
                  <th className="px-5 py-3 font-bold">To</th>
                  <th className="px-5 py-3 font-bold">Reason</th>
                  <th className="px-5 py-3 font-bold">Status</th>
                  <th className="px-5 py-3 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {unassignedLeaves.map(req => (
                  <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3">
                      <p className="font-bold text-slate-900">{req.studentName}</p>
                      <p className="text-[10px] text-slate-500">{req.studentEmail}</p>
                    </td>
                    <td className="px-5 py-3 font-medium">{fmtDate(req.fromDate)}</td>
                    <td className="px-5 py-3 font-medium">{fmtDate(req.toDate)}</td>
                    <td className="px-5 py-3 max-w-[200px] truncate" title={req.reason}>{req.reason}</td>
                    <td className="px-5 py-3">
                      <span className={clsx("px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider", statusColors[req.status])}>
                        {req.status}
                      </span>
                      {req.advisorRemark && <p className="text-[10px] text-slate-500 mt-1 italic">"{req.advisorRemark}"</p>}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {req.status === 'Pending' ? (
                        <div className="flex items-center gap-1.5 justify-end">
                          {rejectId === req.id ? (
                            <div className="flex items-center gap-1">
                              <input value={remark} onChange={e => setRemark(e.target.value)} placeholder="Reason..."
                                className="w-28 px-2 py-1 text-xs border border-slate-300 rounded-md outline-none focus:ring-1 focus:ring-primary" />
                              <button onClick={() => handleReject(req.id)} className="p-1.5 bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition-colors"><FiX size={12} /></button>
                              <button onClick={() => { setRejectId(null); setRemark(''); }} className="text-[10px] text-slate-500 underline">Cancel</button>
                            </div>
                          ) : (
                            <>
                              <button onClick={() => handleApprove(req.id)} className="p-1.5 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors" title="Approve"><FiCheck size={14} /></button>
                              <button onClick={() => setRejectId(req.id)} className="p-1.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors" title="Reject"><FiX size={14} /></button>
                            </>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 font-bold uppercase">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Department Notices */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-card-border bg-slate-50 flex items-center gap-2">
          <FiBell className="text-slate-600" />
          <h2 className="font-bold text-slate-800">Department Notices</h2>
        </div>
        {notices.length === 0 && <p className="p-8 text-center text-slate-400 italic">No notices posted yet.</p>}
        <ul className="divide-y divide-card-border">
          {notices.map(n => (
            <li key={n.id} className="px-6 py-4 flex items-start gap-3">
              <div className="flex-1">
                <p className="text-slate-800 text-sm">{n.content}</p>
                <p className="text-[10px] text-slate-400 mt-1">By {n.postedBy} • {new Date(n.createdAt).toLocaleString()}</p>
              </div>
              <button onClick={async () => { await deleteDoc(doc(db, 'dept_notices', n.id)); fetchData(); }} className="p-1 text-slate-400 hover:text-red-600 rounded"><FiTrash2 size={14} /></button>
            </li>
          ))}
        </ul>
      </div>

      {/* Faculty Members */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-card-border bg-slate-50">
          <h2 className="font-bold text-slate-800 flex items-center gap-2"><FiUsers /> Faculty Members ({faculty.length})</h2>
        </div>
        {faculty.length === 0 && <p className="p-6 text-center text-slate-400 italic">No faculty found in this department.</p>}
        <ul className="divide-y divide-card-border">
          {faculty.map(f => (
            <li key={f.id} className="px-6 py-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-sm font-bold">{(f.name || 'F')[0].toUpperCase()}</div>
              <div>
                <p className="font-bold text-slate-900 text-sm">{f.name}</p>
                <p className="text-[10px] text-slate-500">{f.email} {f.subRole && <span className="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold ml-1">{f.subRole.replace(/_/g, ' ')}</span>}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
