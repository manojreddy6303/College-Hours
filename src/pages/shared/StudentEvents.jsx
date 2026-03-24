import React, { useState, useEffect, useCallback } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiStar, FiPlus, FiTrash2, FiCalendar, FiMapPin } from 'react-icons/fi';
import { clsx } from 'clsx';

const EVENT_TYPES = ['Cultural', 'Technical', 'Sports', 'Council', 'Other'];

export default function StudentEvents() {
  const { userData } = useAuth();
  const canPost = userData?.role === 'student' &&
    ['student_council', 'cultural_head'].includes(userData?.subRole);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState('Cultural');
  const [venue, setVenue] = useState('');
  const [date, setDate] = useState('');
  const [desc, setDesc] = useState('');

  const fetchEvents = useCallback(async () => {
    try {
      const snap = await getDocs(collection(db, 'student_events'));
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setEvents(data);
    } catch (err) { console.error("StudentEvents fetch error:", err); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const handlePost = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'student_events'), {
        title, eventType, venue, date, desc,
        postedBy: userData.name,
        subRole: userData.subRole,
        attendees: [],
        createdAt: new Date().toISOString()
      });
      setTitle(''); setVenue(''); setDate(''); setDesc('');
      setShowForm(false);
    } catch (err) { console.error(err); }
  };

  const handleRegister = async (eventId) => {
    try {
      await updateDoc(doc(db, 'student_events', eventId), {
        attendees: arrayUnion(userData.uid)
      });
      fetchEvents();
    } catch (err) { console.error("Registration error:", err); }
  };

  const typeColors = {
    'Cultural': 'bg-pink-100 text-pink-800',
    'Technical': 'bg-blue-100 text-blue-800',
    'Sports': 'bg-green-100 text-green-800',
    'Council': 'bg-purple-100 text-purple-800',
    'Other': 'bg-slate-100 text-slate-700'
  };

  if (loading) return <div className="p-8 text-slate-500">Loading events...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><FiStar className="text-primary" /> Student Events</h1>
          <p className="text-slate-500 mt-1">Fests, cultural nights, council events, and more.</p>
        </div>
        {canPost && !showForm && (
          <button onClick={() => setShowForm(true)} className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium">
            <FiPlus /> Post Event
          </button>
        )}
      </div>

      {showForm && canPost && (
        <div className="card p-6 border-l-4 border-l-primary">
          <h2 className="text-lg font-bold mb-4">Post New Event</h2>
          <form onSubmit={handlePost} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Event Title</label>
                <input required value={title} onChange={e => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="e.g. Annual Cultural Fest" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Event Type</label>
                <select value={eventType} onChange={e => setEventType(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none bg-white">
                  {EVENT_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Venue</label>
                <input value={venue} onChange={e => setVenue(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="e.g. Seminar Hall A" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Event Date</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
              <textarea rows={3} value={desc} onChange={e => setDesc(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none resize-none" placeholder="Event details, registration info..." />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-blue-700">Post Event</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {events.length === 0 && <p className="col-span-2 text-center text-slate-500 italic p-10">No events posted yet.</p>}
        {events.map(ev => (
          <div key={ev.id} className="card p-5 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-lg font-black text-slate-900">{ev.title}</h3>
              <div className="flex items-center gap-2">
                <span className={clsx('text-xs font-bold px-2 py-1 rounded-full', typeColors[ev.eventType] || 'bg-slate-100 text-slate-600')}>{ev.eventType}</span>
                {canPost && <button onClick={() => deleteDoc(doc(db, 'student_events', ev.id))} className="p-1 text-slate-400 hover:text-red-600 rounded"><FiTrash2 size={14} /></button>}
              </div>
            </div>
            {ev.desc && <p className="text-sm text-slate-600 mb-3">{ev.desc}</p>}
            
            <div className="mt-2 mb-3">
              {ev.attendees?.includes(userData.uid) ? (
                <button disabled className="bg-emerald-100 text-emerald-800 px-4 py-1.5 rounded-lg text-xs font-bold w-full sm:w-auto">
                  ✓ Registered
                </button>
              ) : (
                <button 
                  onClick={() => handleRegister(ev.id)}
                  className="bg-primary hover:bg-blue-700 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition-colors w-full sm:w-auto shadow-sm"
                >
                  Register Now
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-slate-500 font-semibold border-t border-slate-100 pt-3">
              {ev.venue && <span className="flex items-center gap-1"><FiMapPin size={11} /> {ev.venue}</span>}
              {ev.date && <span className="flex items-center gap-1"><FiCalendar size={11} /> {new Date(ev.date).toLocaleDateString()}</span>}
            </div>
            <p className="text-[10px] text-slate-400 mt-2">Posted by {ev.postedBy}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
