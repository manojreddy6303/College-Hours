import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiPlus, FiEdit2, FiAlertCircle, FiInfo, FiBell, FiTrash2 } from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';
import { clsx } from 'clsx';

export default function Announcements() {
  const { userData } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Form State
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('normal');

  const canPost = userData && (userData.role === 'admin' || userData.role === 'faculty');

  useEffect(() => {
    const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAnnouncements(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const openForm = (announcement = null) => {
    if (announcement) {
      setEditingId(announcement.id);
      setTitle(announcement.title);
      setDescription(announcement.description);
      setPriority(announcement.priority);
    } else {
      setEditingId(null);
      setTitle('');
      setDescription('');
      setPriority('normal');
    }
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setTitle('');
    setDescription('');
    setPriority('normal');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateDoc(doc(db, 'announcements', editingId), {
          title, description, priority
        });
      } else {
        await addDoc(collection(db, 'announcements'), {
          title,
          description,
          priority,
          postedBy: userData.name,
          postedByUid: userData.uid,
          createdAt: serverTimestamp()
        });
      }
      closeForm();
    } catch (err) {
      console.error("Error saving announcement:", err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this announcement?")) {
      await deleteDoc(doc(db, 'announcements', id));
    }
  };

  const getPriorityIcon = (p) => {
    if (p === 'urgent') return <FiAlertCircle className="text-red-500" />;
    if (p === 'important') return <FiBell className="text-amber-500" />;
    return <FiInfo className="text-green-500" />;
  };

  const getPriorityClass = (p) => {
    if (p === 'urgent') return 'bg-red-50 text-red-700 border-red-200';
    if (p === 'important') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-green-50 text-green-700 border-green-200';
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border">
        <h1 className="text-2xl font-bold text-slate-900">Announcements</h1>
        {canPost && !showForm && (
          <button 
            onClick={() => openForm()}
            className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <FiPlus /> New Announcement
          </button>
        )}
      </div>

      {showForm && (
        <div className="card p-6 border-l-4 border-l-primary animate-in fade-in slide-in-from-top-4">
          <h2 className="text-lg font-bold mb-4">{editingId ? 'Edit Announcement' : 'Post Announcement'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
              <input type="text" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={title} onChange={e => setTitle(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
              <textarea required rows="3" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={description} onChange={e => setDescription(e.target.value)}></textarea>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
              <select className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={priority} onChange={e => setPriority(e.target.value)}>
                <option value="normal">Normal</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>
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

      <div className="space-y-4">
        {announcements.length === 0 && (
          <div className="p-8 text-center text-slate-500 card">No announcements yet.</div>
        )}
        {announcements.map(ann => (
          <div key={ann.id} className="card p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span className={clsx("flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border", getPriorityClass(ann.priority))}>
                    {getPriorityIcon(ann.priority)}
                    <span className="capitalize">{ann.priority}</span>
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">{ann.title}</h3>
                </div>
                <p className="text-slate-600 mb-3 whitespace-pre-wrap">{ann.description}</p>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium">Posted by {ann.postedBy}</span>
                  <span>•</span>
                  <span>{ann.createdAt?.toDate ? formatDistanceToNow(ann.createdAt.toDate(), { addSuffix: true }) : 'Just now'}</span>
                </div>
              </div>
              
              {/* Edit/Delete accessible to creator or admin */}
              {userData && (userData.uid === ann.postedByUid || userData.role === 'admin') && (
                <div className="flex items-center gap-2">
                  <button onClick={() => openForm(ann)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                    <FiEdit2 />
                  </button>
                  <button onClick={() => handleDelete(ann.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                    <FiTrash2 />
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
