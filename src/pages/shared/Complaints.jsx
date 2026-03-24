import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, where, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiPlus, FiAlertCircle, FiClock, FiCheckCircle, FiCheck } from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';
import { clsx } from 'clsx';

export default function Complaints() {
  const { userData } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Academic');
  
  const [responses, setResponses] = useState({});

  const isComplaintStaff = userData?.role === 'staff' && userData?.subRole === 'complaint_staff';
  const isStudent = userData?.role === 'student';

  useEffect(() => {
    if (!userData) return;
    
    let q;
    // Both students and complaint_staff can view, but students only see theirs.
    if (isComplaintStaff || userData?.role === 'admin') {
      q = query(collection(db, 'complaints'), orderBy('createdAt', 'desc'));
    } else if (isStudent) {
      q = query(collection(db, 'complaints'), where('raisedByUid', '==', userData.uid));
    } else {
      setLoading(false);
      return; 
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

      setComplaints(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [userData, isComplaintStaff, isStudent]);

  const handleRaise = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'complaints'), {
        title,
        description,
        category,
        status: 'pending',
        raisedBy: userData.name,
        raisedByUid: userData.uid,
        createdAt: serverTimestamp()
      });
      setShowForm(false);
      setTitle(''); setDescription(''); setCategory('Academic');
    } catch (err) {
      console.error("Error raising complaint:", err);
    }
  };

  const handleUpdateStatus = async (complaintId, newStatus) => {
    const updateData = {
      status: newStatus,
      updatedAt: serverTimestamp()
    };
    
    const responseText = responses[complaintId];
    if (responseText !== undefined && responseText.trim() !== '') {
      updateData.response = responseText;
      updateData.assignedTo = userData.name;
    }
    
    try {
      await updateDoc(doc(db, 'complaints', complaintId), updateData);
      setResponses({...responses, [complaintId]: ''});
    } catch (err) {
      console.error("Error updating complaint:", err);
    }
  };

  const getStatusBadge = (status) => {
    if (status === 'resolved') return <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold uppercase flex items-center gap-1.5"><FiCheck/> Resolved</span>;
    if (status === 'in-progress') return <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-bold uppercase flex items-center gap-1.5"><FiClock/> In Progress</span>;
    return <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold uppercase flex items-center gap-1.5"><FiAlertCircle/> Pending</span>;
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Complaints Helpdesk</h1>
          <p className="text-slate-500 mt-1">Raise and track your issues securely.</p>
        </div>
        {isStudent && !showForm && (
          <button 
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm"
          >
            <FiPlus /> Raise Complaint
          </button>
        )}
      </div>

      {showForm && isStudent && (
        <div className="card p-6 border-l-4 border-l-red-500 animate-in fade-in slide-in-from-top-4 shadow-sm">
          <h2 className="text-lg font-bold mb-5 flex items-center gap-2 text-slate-800">
             <FiAlertCircle className="text-red-500" /> New Complaint
          </h2>
          <form onSubmit={handleRaise} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title / Subject</label>
                <input type="text" required placeholder="Brief description of the issue" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-red-500 outline-none" value={title} onChange={e => setTitle(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                <select className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-red-500 outline-none bg-white" value={category} onChange={e => setCategory(e.target.value)}>
                  <option>Academic</option>
                  <option>Hostel</option>
                  <option>Transport</option>
                  <option>Canteen</option>
                  <option>Administration</option>
                  <option>Other</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Detailed Description</label>
              <textarea required rows="4" placeholder="Provide as much detail as possible..." className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-red-500 outline-none" value={description} onChange={e => setDescription(e.target.value)}></textarea>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium transition-colors">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors shadow-sm">Submit Complaint</button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-4 text-slate-800">
        {complaints.length === 0 && (
          <div className="p-10 text-center text-slate-500 card bg-slate-50 border-dashed">No complaints registered yet.</div>
        )}
        
        {complaints.map(c => (
          <div key={c.id} className="card overflow-hidden transition-shadow hover:shadow-md">
            <div className="p-6">
              <div className="flex justify-between items-start gap-4 mb-4">
                <div className="flex items-center gap-3">
                   {getStatusBadge(c.status)}
                   <span className="text-xs font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md tracking-wide">
                     {c.category}
                   </span>
                </div>
                <div className="text-xs text-slate-500 font-medium text-right">
                   {c.createdAt?.toDate ? formatDistanceToNow(c.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
                </div>
              </div>
              
              <h3 className="text-xl font-bold text-slate-900 mb-2">{c.title}</h3>
              <p className="text-slate-700 text-[15px] whitespace-pre-wrap leading-relaxed">{c.description}</p>
              
              <div className="text-sm font-medium text-slate-500 mt-4 flex items-center gap-2">
                 Raised by <span className="text-slate-800">{c.raisedBy}</span>
              </div>
            </div>
            
            {/* Resolution Block */}
            {c.status === 'resolved' && c.response && (
               <div className="bg-emerald-50/50 border-t border-emerald-100 p-6">
                 <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-widest mb-2 flex items-center gap-2">
                    <FiCheck /> Official Resolution Details
                 </h4>
                 <p className="text-sm text-slate-800 font-medium whitespace-pre-wrap leading-relaxed">{c.response}</p>
                 <p className="text-xs font-medium text-emerald-700/70 mt-3">— Addressed by {c.assignedTo}</p>
               </div>
            )}
            
            {/* In Progress Block */}
            {c.status === 'in-progress' && c.response && (
               <div className="bg-amber-50/50 border-t border-amber-100 p-6">
                 <h4 className="text-xs font-bold text-amber-800 uppercase tracking-widest mb-2 flex items-center gap-2">
                    <FiClock /> Latest Staff Note
                 </h4>
                 <p className="text-sm text-slate-800 font-medium whitespace-pre-wrap leading-relaxed">{c.response}</p>
               </div>
            )}

            {/* Staff Controls */}
            {isComplaintStaff && c.status !== 'resolved' && (
              <div className="mt-2 p-6 bg-slate-50 border-t border-slate-200">
                <h4 className="text-sm font-bold text-slate-700 mb-3">Update Status & Add Note</h4>
                <div className="flex flex-col gap-3">
                   <textarea 
                     className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none text-sm transition-all bg-white"
                     rows="2"
                     placeholder="Type official response or progress note here to share with the student..."
                     value={responses[c.id] || ''}
                     onChange={(e) => setResponses({...responses, [c.id]: e.target.value})}
                   ></textarea>
                   <div className="flex justify-end gap-3">
                     <button 
                       onClick={() => handleUpdateStatus(c.id, 'in-progress')}
                       className="px-4 py-2 bg-white border border-amber-300 hover:bg-amber-50 text-amber-700 rounded-lg text-sm font-bold transition-colors shadow-sm"
                     >
                       Set In-Progress
                     </button>
                     <button 
                       onClick={() => handleUpdateStatus(c.id, 'resolved')}
                       className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-bold transition-colors shadow-sm"
                     >
                       Mark Resolved
                     </button>
                   </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
