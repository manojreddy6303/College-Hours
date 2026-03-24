import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiCalendar, FiCheck, FiX, FiFilter } from 'react-icons/fi';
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

export default function LeaveRequests() {
  const { userData } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [rejectId, setRejectId] = useState(null);
  const [remark, setRemark] = useState('');

  useEffect(() => {
    if (!userData?.uid) return;
    const q = query(collection(db, 'leaveRequests'), where('deptAttendanceInchargeId', '==', userData.uid));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => {
        const da = a.createdAt ? (a.createdAt.toDate ? a.createdAt.toDate() : new Date(a.createdAt)) : 0;
        const db2 = b.createdAt ? (b.createdAt.toDate ? b.createdAt.toDate() : new Date(b.createdAt)) : 0;
        return db2 - da;
      });
      setRequests(data);
      setLoading(false);
    }, (err) => { console.error("Leave requests error:", err); setLoading(false); });
    return unsub;
  }, [userData]);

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

  const filtered = filter === 'All' ? requests : requests.filter(r => r.status === filter);

  if (loading) return <div className="p-8 text-slate-500">Loading leave requests...</div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><FiCalendar className="text-primary" /> Leave Requests</h1>
          <p className="text-slate-500 mt-1">Review and manage student leave requests for your department.</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        <FiFilter className="text-slate-500" />
        {['All', 'Pending', 'Approved', 'Rejected'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={clsx("px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-colors border",
              filter === f ? 'bg-primary text-white border-primary' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            )}>
            {f} {f !== 'All' && `(${requests.filter(r => f === 'All' || r.status === f).length})`}
          </button>
        ))}
      </div>

      {/* Requests Table */}
      <div className="card overflow-hidden border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-bold">Student</th>
                <th className="px-5 py-3 font-bold">Department</th>
                <th className="px-5 py-3 font-bold">From</th>
                <th className="px-5 py-3 font-bold">To</th>
                <th className="px-5 py-3 font-bold">Reason</th>
                <th className="px-5 py-3 font-bold">Note</th>
                <th className="px-5 py-3 font-bold">Status</th>
                <th className="px-5 py-3 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 && (
                <tr><td colSpan="8" className="p-10 text-center text-slate-500 italic">No leave requests found.</td></tr>
              )}
              {filtered.map(req => (
                <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3">
                    <p className="font-bold text-slate-900">{req.studentName}</p>
                    <p className="text-[10px] text-slate-500">{req.studentEmail}</p>
                  </td>
                  <td className="px-5 py-3 text-xs font-semibold text-slate-600">{req.department || 'N/A'}</td>
                  <td className="px-5 py-3 font-medium">{fmtDate(req.fromDate)}</td>
                  <td className="px-5 py-3 font-medium">{fmtDate(req.toDate)}</td>
                  <td className="px-5 py-3 max-w-[200px] truncate" title={req.reason}>{req.reason}</td>
                  <td className="px-5 py-3 text-slate-500 max-w-[120px] truncate" title={req.supportingNote}>{req.supportingNote || '—'}</td>
                  <td className="px-5 py-3">
                    <span className={clsx("px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider", statusColors[req.status] || 'bg-slate-100 text-slate-600')}>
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
    </div>
  );
}
