import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, deleteDoc, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiPlus, FiCalendar, FiClock, FiEdit2, FiTrash2 } from 'react-icons/fi';
import { clsx } from 'clsx';

export default function Deadlines() {
  const { userData } = useAuth();
  const [deadlines, setDeadlines] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [subject, setSubject] = useState('');
  const [taskName, setTaskName] = useState('');
  const [dueDate, setDueDate] = useState('');
  
  const canPost = userData && userData.role === 'faculty';

  useEffect(() => {
    const q = query(collection(db, 'deadlines'), orderBy('dueDate', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setDeadlines(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const openForm = (dl = null) => {
    if (dl) {
      setEditingId(dl.id);
      setSubject(dl.subject);
      setTaskName(dl.taskName);
      setDueDate(dl.dueDate);
    } else {
      setEditingId(null);
      setSubject('');
      setTaskName('');
      setDueDate('');
    }
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setSubject('');
    setTaskName('');
    setDueDate('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
         await updateDoc(doc(db, 'deadlines', editingId), {
           subject, taskName, dueDate
         });
      } else {
        await addDoc(collection(db, 'deadlines'), {
          subject,
          taskName,
          dueDate,
          createdBy: userData.name,
          createdByUid: userData.uid,
          createdAt: serverTimestamp()
        });
      }
      closeForm();
    } catch (err) {
      console.error("Error saving deadline:", err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Delete this deadline?")) {
      await deleteDoc(doc(db, 'deadlines', id));
    }
  };

  const getDaysRemainingInfo = (dateString) => {
    const target = new Date(dateString);
    const now = new Date();
    const diffTime = target - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { text: 'Expired', color: 'bg-slate-100 text-slate-600' };
    if (diffDays <= 3) return { text: `${diffDays} days left`, color: 'bg-red-100 text-red-700' };
    if (diffDays <= 7) return { text: `${diffDays} days left`, color: 'bg-amber-100 text-amber-700' };
    return { text: `${diffDays} days left`, color: 'bg-green-100 text-green-700' };
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border">
        <h1 className="text-2xl font-bold text-slate-900">Academic Deadlines</h1>
        {canPost && !showForm && (
          <button 
            onClick={() => openForm()}
            className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <FiPlus /> New Deadline
          </button>
        )}
      </div>

      {showForm && (
        <div className="card p-6 border-l-4 border-l-primary animate-in fade-in slide-in-from-top-4">
          <h2 className="text-lg font-bold mb-4">{editingId ? 'Edit Deadline' : 'Post Deadline'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
                <input type="text" required placeholder="e.g. Computer Networks" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={subject} onChange={e => setSubject(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Task/Assignment</label>
                <input type="text" required placeholder="e.g. Assignment 2" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={taskName} onChange={e => setTaskName(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Due Date & Time</label>
              <input type="datetime-local" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={dueDate} onChange={e => setDueDate(e.target.value)} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={closeForm} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium transition-colors">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                {editingId ? 'Save Changes' : 'Post'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {deadlines.length === 0 && (
          <div className="p-8 text-center text-slate-500 card col-span-full">No active deadlines.</div>
        )}
        {deadlines.map(dl => {
          const badge = getDaysRemainingInfo(dl.dueDate);
          const isPassed = new Date(dl.dueDate) < new Date();
          
          return (
            <div key={dl.id} className={`card p-5 relative group ${isPassed ? 'opacity-60' : ''}`}>
              
              {/* Edit / Delete Buttons Overlay */}
              {userData && userData.uid === dl.createdByUid && (
                 <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white shadow-sm border rounded-lg overflow-hidden">
                    <button onClick={() => openForm(dl)} className="p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition-colors"><FiEdit2 size={14} /></button>
                    <div className="w-px bg-slate-200"></div>
                    <button onClick={() => handleDelete(dl.id)} className="p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"><FiTrash2 size={14}/></button>
                 </div>
              )}

              <div className="flex items-start justify-between mt-1">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                     <span className="inline-block px-2.5 py-1 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-full text-[10px] font-bold tracking-wide uppercase">
                        {dl.subject}
                     </span>
                     <span className={clsx("px-2.5 py-1 rounded-full text-[10px] font-bold uppercase", badge.color)}>
                        {badge.text}
                     </span>
                  </div>
                  
                  <h3 className="text-lg font-bold text-slate-900 mb-1">{dl.taskName}</h3>
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-600 mt-2">
                    <FiCalendar /> {new Date(dl.dueDate).toLocaleDateString()} 
                    &nbsp;<FiClock /> {new Date(dl.dueDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-card-border text-xs text-slate-400">
                Posted by {dl.createdBy}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
