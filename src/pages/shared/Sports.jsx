import React, { useState, useEffect, useCallback } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiActivity, FiPlus, FiTrash2, FiCalendar, FiMapPin } from 'react-icons/fi';
import { clsx } from 'clsx';

const SPORTS_LIST = ['Cricket', 'Football', 'Basketball', 'Volleyball', 'Badminton', 'Athletics', 'Chess', 'Other'];

export default function Sports() {
  const { userData } = useAuth();
  const isCaptain = userData?.role === 'student' && userData?.subRole === 'sports_captain';
  const [notices, setNotices] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [sport, setSport] = useState('Cricket');
  const [date, setDate] = useState('');
  const [venue, setVenue] = useState('');
  const [desc, setDesc] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [noticesSnap, regsSnap] = await Promise.all([
        getDocs(collection(db, 'sports_notices')),
        getDocs(collection(db, 'sports_registrations'))
      ]);
      setNotices(noticesSnap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
      setRegistrations(regsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) { console.error("Sports fetch error:", err); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handlePost = async (e) => {
    e.preventDefault();
    await addDoc(collection(db, 'sports_notices'), {
      title, sport, date, venue, desc,
      postedBy: userData.name,
      createdAt: new Date().toISOString()
    });
    setTitle(''); setDate(''); setVenue(''); setDesc('');
    setShowForm(false);
    fetchData();
  };

  const handleRegister = async (noticeId, sportName) => {
    const already = registrations.find(r => r.noticeId === noticeId && r.uid === userData.uid);
    if (already) return alert('You are already registered!');
    await addDoc(collection(db, 'sports_registrations'), {
      noticeId, sport: sportName, uid: userData.uid, name: userData.name,
      registeredAt: new Date().toISOString()
    });
    alert('Registered successfully!');
  };

  if (loading) return <div className="p-8 text-slate-500">Loading sports...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><FiActivity className="text-primary" /> Sports</h1>
          <p className="text-slate-500 mt-1">Team registrations, tournaments, and sports events.</p>
        </div>
        {isCaptain && !showForm && (
          <button onClick={() => setShowForm(true)} className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium">
            <FiPlus /> Post Notice
          </button>
        )}
      </div>

      {showForm && isCaptain && (
        <div className="card p-6 border-l-4 border-l-primary">
          <h2 className="text-lg font-bold mb-4">Post Sports Notice</h2>
          <form onSubmit={handlePost} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                <input required value={title} onChange={e => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="e.g. Inter-Class Cricket Tournament" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Sport</label>
                <select value={sport} onChange={e => setSport(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none bg-white">
                  {SPORTS_LIST.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Venue</label>
                <input value={venue} onChange={e => setVenue(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="e.g. Sports Ground" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Details</label>
              <textarea rows={2} value={desc} onChange={e => setDesc(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none resize-none" />
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-blue-700">Post</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {notices.length === 0 && <p className="col-span-2 text-center text-slate-500 italic p-10">No sports notices posted yet.</p>}
        {notices.map(n => (
          <div key={n.id} className="card p-5 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-black text-slate-900">{n.title}</h3>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-800">{n.sport}</span>
              </div>
              {isCaptain && <button onClick={() => deleteDoc(doc(db, 'sports_notices', n.id))} className="p-1 text-slate-400 hover:text-red-600 rounded"><FiTrash2 size={14} /></button>}
            </div>
            {n.desc && <p className="text-sm text-slate-600 mb-3">{n.desc}</p>}
            <div className="flex flex-wrap gap-3 text-xs text-slate-500 font-semibold border-t border-slate-100 pt-3 mb-3">
              {n.venue && <span className="flex items-center gap-1"><FiMapPin size={11} /> {n.venue}</span>}
              {n.date && <span className="flex items-center gap-1"><FiCalendar size={11} /> {new Date(n.date).toLocaleDateString()}</span>}
            </div>
            <button onClick={() => handleRegister(n.id, n.sport)} className="w-full py-1.5 text-xs font-bold uppercase tracking-wider bg-green-50 hover:bg-green-100 text-green-700 rounded-lg border border-green-200 transition-colors">
              Register for {n.sport}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
