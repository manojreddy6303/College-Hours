import React, { useState, useEffect, useCallback } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiBookOpen, FiPlus, FiTrash2, FiCalendar } from 'react-icons/fi';
import { clsx } from 'clsx';

const RESEARCH_TYPES = ['Paper', 'Lab Schedule', 'Grant Notice', 'Conference', 'Workshop', 'Other'];

export default function Research() {
  const { userData } = useAuth();
  const isResearcher = userData?.role === 'faculty' && userData?.subRole === 'research_faculty';
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [researchType, setResearchType] = useState('Paper');
  const [date, setDate] = useState('');
  const [desc, setDesc] = useState('');

  const fetchPosts = useCallback(async () => {
    try {
      const snap = await getDocs(collection(db, 'research_notices'));
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setPosts(data);
    } catch (err) { console.error("Research fetch error:", err); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  const handlePost = async (e) => {
    e.preventDefault();
    await addDoc(collection(db, 'research_notices'), {
      title, researchType, date, desc,
      postedBy: userData.name,
      createdAt: new Date().toISOString()
    });
    setTitle(''); setDate(''); setDesc('');
    setShowForm(false);
    fetchPosts();
  };

  const typeColors = {
    'Paper': 'bg-purple-100 text-purple-800',
    'Lab Schedule': 'bg-blue-100 text-blue-800',
    'Grant Notice': 'bg-green-100 text-green-800',
    'Conference': 'bg-amber-100 text-amber-800',
    'Workshop': 'bg-pink-100 text-pink-800',
    'Other': 'bg-slate-100 text-slate-600'
  };

  if (loading) return <div className="p-8 text-slate-500">Loading research notices...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><FiBookOpen className="text-primary" /> Research</h1>
          <p className="text-slate-500 mt-1">Research papers, lab schedules, grants, and conferences.</p>
        </div>
        {isResearcher && !showForm && (
          <button onClick={() => setShowForm(true)} className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium">
            <FiPlus /> Post Notice
          </button>
        )}
      </div>

      {showForm && isResearcher && (
        <div className="card p-6 border-l-4 border-l-primary">
          <h2 className="text-lg font-bold mb-4">Post Research Notice</h2>
          <form onSubmit={handlePost} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                <input required value={title} onChange={e => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="e.g. IEEE Paper Submission Call" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Notice Type</label>
                <select value={researchType} onChange={e => setResearchType(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none bg-white">
                  {RESEARCH_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date / Deadline</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
              <textarea rows={3} value={desc} onChange={e => setDesc(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none resize-none" placeholder="Details, deadline, requirements..." />
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-blue-700">Post</button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-4">
        {posts.length === 0 && <p className="text-center text-slate-500 italic p-10">No research notices posted yet.</p>}
        {posts.map(post => (
          <div key={post.id} className="card p-5 flex items-start gap-4 hover:shadow-md transition-shadow">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-1">
                <h3 className="font-black text-slate-900">{post.title}</h3>
                <span className={clsx('text-xs font-bold px-2 py-0.5 rounded-full', typeColors[post.researchType] || 'bg-slate-100 text-slate-600')}>{post.researchType}</span>
              </div>
              {post.desc && <p className="text-sm text-slate-600 mb-2">{post.desc}</p>}
              <div className="flex items-center gap-3 text-xs text-slate-500 font-semibold">
                {post.date && <span className="flex items-center gap-1"><FiCalendar size={11} /> {new Date(post.date).toLocaleDateString()}</span>}
                <span>By {post.postedBy}</span>
              </div>
            </div>
            {isResearcher && (
              <button onClick={() => deleteDoc(doc(db, 'research_notices', post.id))} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all">
                <FiTrash2 size={16} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
