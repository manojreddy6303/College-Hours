import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiCalendar, FiClock, FiUser, FiCheck, FiX, FiFileText } from 'react-icons/fi';

const APPOINTMENT_TYPES = ['Session', 'Doubt Clarification', 'PPT Review', 'Project Discussion', 'Other'];

export default function Appointments() {
  const { userData } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [showForm, setShowForm] = useState(false);
  const [facultyId, setFacultyId] = useState('');
  const [type, setType] = useState(APPOINTMENT_TYPES[0]);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');

  const isStudent = userData?.role === 'student';
  const isFaculty = userData?.role === 'faculty';

  useEffect(() => {
    if (!userData) return;

    let q;
    if (isStudent) {
      q = query(collection(db, 'appointments'), where('studentId', '==', userData.uid));
    } else if (isFaculty) {
      q = query(collection(db, 'appointments'), where('facultyId', '==', userData.uid));
    } else {
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setAppointments(data);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching appointments:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userData, isStudent, isFaculty]);

  useEffect(() => {
    if (isStudent) {
      const fetchFaculty = async () => {
        try {
          const q = query(collection(db, 'users'), where('role', '==', 'faculty'));
          const snap = await getDocs(q);
          const fList = snap.docs.map(d => ({ ...d.data(), uid: d.data().uid || d.id }));
          setFacultyList(fList);
          if (fList.length > 0) setFacultyId(fList[0].uid);
        } catch (err) {
          console.error("Error fetching faculty", err);
        }
      };
      fetchFaculty();
    }
  }, [isStudent]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!facultyId || !date || !time) return;

    try {
      const selectedFaculty = facultyList.find(f => f.uid === facultyId);
      await addDoc(collection(db, 'appointments'), {
        studentId: userData.uid,
        studentName: userData.name,
        facultyId: facultyId,
        facultyName: selectedFaculty?.name || 'Faculty',
        type,
        date,
        time,
        reason,
        status: 'pending',
        createdAt: new Date().toISOString()
      });
      setShowForm(false);
      setDate(''); setTime(''); setReason('');
    } catch (err) {
      console.error("Error booking appointment", err);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await updateDoc(doc(db, 'appointments', id), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.error("Error updating status", err);
    }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'approved': return <span className="bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full text-xs font-bold">Approved</span>;
      case 'declined': return <span className="bg-rose-100 text-rose-800 px-3 py-1 rounded-full text-xs font-bold">Declined</span>;
      default: return <span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-xs font-bold">Pending</span>;
    }
  };

  if (loading) return <div className="p-8 text-slate-500">Loading appointments...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-card-border">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FiCalendar className="text-primary" /> Appointments
          </h1>
          <p className="text-slate-500 mt-1">
            {isStudent ? 'Book sessions, doubts and PPT reviews with faculty.' : 'Manage student appointment requests.'}
          </p>
        </div>
        {isStudent && !showForm && (
          <button onClick={() => setShowForm(true)} className="bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium shadow-sm flex items-center gap-2">
             Book Appointment
          </button>
        )}
      </div>

      {showForm && isStudent && (
        <div className="card p-6 border-l-4 border-l-primary mb-6 shadow-md">
          <h2 className="text-lg font-bold mb-4 text-slate-900">New Appointment Request</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Select Faculty</label>
                <select required value={facultyId} onChange={e => setFacultyId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none bg-white font-medium">
                  <option value="" disabled>Choose a faculty member</option>
                  {facultyList.map(f => <option key={f.uid} value={f.uid}>{f.name} ({f.department || 'Faculty'})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Type of Session</label>
                <select value={type} onChange={e => setType(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none bg-white font-medium">
                  {APPOINTMENT_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Requested Date</label>
                <input required type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none text-sm" min={new Date().toISOString().split('T')[0]} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Requested Time</label>
                <input required type="time" value={time} onChange={e => setTime(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Reason / Notes</label>
              <textarea rows={3} value={reason} onChange={e => setReason(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none resize-none text-sm" placeholder="Briefly describe the purpose of this appointment..." />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-bold">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors">Submit Request</button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-4">
        {appointments.length === 0 && (
           <p className="text-center text-slate-500 font-medium italic p-10 card">No appointments found.</p>
        )}
        {appointments.map(app => (
          <div key={app.id} className="card p-5 group hover:shadow-md transition-shadow">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-3 py-1 rounded-full text-[10px] uppercase tracking-wider font-black">{app.type}</span>
                  {getStatusBadge(app.status)}
                </div>
                
                <h3 className="text-lg font-black text-slate-900 mt-2 tracking-tight">
                  {isStudent ? `Appointment with ${app.facultyName}` : `Request from ${app.studentName}`}
                </h3>
                
                <div className="flex flex-wrap gap-4 text-xs tracking-wide text-slate-600 font-bold uppercase mt-2">
                  <span className="flex items-center gap-1.5"><FiCalendar className="text-primary" size={14}/> {app.date}</span>
                  <span className="flex items-center gap-1.5"><FiClock className="text-primary" size={14}/> {app.time}</span>
                  <span className="flex items-center gap-1.5"><FiUser className="text-primary" size={14}/> {isStudent ? app.facultyName : app.studentName}</span>
                </div>
                
                {app.reason && (
                  <div className="mt-4 p-3.5 bg-slate-50 rounded-xl border border-slate-200/60 text-[13px] text-slate-700">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5 mb-1 text-[11px] uppercase tracking-wider"><FiFileText size={14} className="text-slate-400" /> Topic / Notes</span>
                    {app.reason}
                  </div>
                )}
              </div>
              
              {isFaculty && app.status === 'pending' && (
                <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-center gap-2 shrink-0 border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-5 mt-2 md:mt-0">
                  <button onClick={() => handleStatusChange(app.id, 'approved')} className="flex items-center justify-center gap-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200 px-4 py-2 rounded-xl text-xs font-bold transition-all w-full">
                    <FiCheck size={16} /> Approve
                  </button>
                  <button onClick={() => handleStatusChange(app.id, 'declined')} className="flex items-center justify-center gap-1.5 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white border border-rose-200 px-4 py-2 rounded-xl text-xs font-bold transition-all w-full">
                    <FiX size={16} /> Decline
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
