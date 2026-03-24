import React, { useState, useEffect, useCallback } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiHeart, FiPlus, FiTrash2, FiCalendar, FiMapPin, FiCheckCircle } from 'react-icons/fi';

export default function NSS() {
  const { userData } = useAuth();
  const isVolunteer = userData?.role === 'student' && userData?.subRole === 'nss_volunteer';
  const canAdvisoryView = userData?.role === 'faculty' && userData?.subRole === 'dept_attendance_incharge';
  const [activities, setActivities] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [desc, setDesc] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [actSnap, enrSnap] = await Promise.all([
        getDocs(collection(db, 'nss_activities')),
        getDocs(collection(db, 'nss_enrollments'))
      ]);
      setActivities(actSnap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
      setEnrollments(enrSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) { console.error("NSS fetch error:", err); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handlePost = async (e) => {
    e.preventDefault();
    await addDoc(collection(db, 'nss_activities'), {
      title, date, location, desc,
      postedBy: userData.name,
      createdAt: new Date().toISOString()
    });
    setTitle(''); setDate(''); setLocation(''); setDesc('');
    setShowForm(false);
    fetchData();
  };

  const handleEnroll = async (activityId, activityTitle) => {
    const already = enrollments.find(e => e.activityId === activityId && e.uid === userData.uid);
    if (already) return alert('Already enrolled!');
    await addDoc(collection(db, 'nss_enrollments'), {
      activityId, activityTitle, uid: userData.uid, name: userData.name,
      enrolledAt: new Date().toISOString()
    });
    alert('Enrolled successfully!');
  };

  const myEnrollments = enrollments.filter(e => e.uid === userData?.uid).map(e => e.activityId);

  if (loading) return <div className="p-8 text-slate-500">Loading NSS activities...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><FiHeart className="text-primary" /> NSS Activities</h1>
          <p className="text-slate-500 mt-1">Community service, social initiatives, and volunteer tasks.</p>
        </div>
        {isVolunteer && !showForm && (
          <button onClick={() => setShowForm(true)} className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium">
            <FiPlus /> Post Activity
          </button>
        )}
      </div>

      {isVolunteer && !canAdvisoryView && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-5 py-3 text-sm text-green-800 font-medium">
          You are enrolled in {myEnrollments.length} NSS activity/activities. Keep volunteering! 🌱
        </div>
      )}

      {showForm && isVolunteer && (
        <div className="card p-6 border-l-4 border-l-primary">
          <h2 className="text-lg font-bold mb-4">Post NSS Activity</h2>
          <form onSubmit={handlePost} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Activity Title</label>
                <input required value={title} onChange={e => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="e.g. Village Cleanliness Drive" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
                <input value={location} onChange={e => setLocation(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="e.g. Nearby Village" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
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
        {activities.length === 0 && <p className="col-span-2 text-center text-slate-500 italic p-10">No NSS activities posted yet.</p>}
        {activities.map(act => {
          const enrolled = myEnrollments.includes(act.id);
          return (
            <div key={act.id} className="card p-5 hover:shadow-md transition-shadow border-l-4 border-l-green-400">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-black text-slate-900">{act.title}</h3>
                {isVolunteer && <button onClick={() => deleteDoc(doc(db, 'nss_activities', act.id))} className="p-1 text-slate-400 hover:text-red-600 rounded"><FiTrash2 size={14} /></button>}
              </div>
              {act.desc && <p className="text-sm text-slate-600 mb-3">{act.desc}</p>}
              <div className="flex flex-wrap gap-3 text-xs text-slate-500 font-semibold border-t border-slate-100 pt-3 mb-3">
                {act.location && <span className="flex items-center gap-1"><FiMapPin size={11} /> {act.location}</span>}
                {act.date && <span className="flex items-center gap-1"><FiCalendar size={11} /> {new Date(act.date).toLocaleDateString()}</span>}
              </div>
              {!canAdvisoryView && (
                enrolled ? (
                  <div className="w-full py-1.5 text-xs font-bold uppercase tracking-wider bg-green-50 text-green-700 rounded-lg border border-green-200 text-center flex items-center justify-center gap-1">
                    <FiCheckCircle /> Enrolled
                  </div>
                ) : (
                  <button onClick={() => handleEnroll(act.id, act.title)} className="w-full py-1.5 text-xs font-bold uppercase tracking-wider bg-slate-50 hover:bg-green-50 text-slate-700 hover:text-green-700 rounded-lg border border-slate-200 hover:border-green-200 transition-colors">
                    Enroll
                  </button>
                )
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
