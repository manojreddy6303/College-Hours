import React, { useState, useEffect, useCallback } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiBriefcase, FiPlus, FiTrash2, FiMapPin, FiCalendar } from 'react-icons/fi';
import { clsx } from 'clsx';

const TYPES = ['Full Time', 'Internship', 'Part Time', 'Research'];

export default function Placements() {
  const { userData } = useAuth();
  const isOfficer = userData?.role === 'faculty' && userData?.subRole === 'placement_officer';
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [type, setType] = useState('Full Time');
  const [location, setLocation] = useState('');
  const [ctc, setCtc] = useState('');
  const [deadline, setDeadline] = useState('');
  const [description, setDescription] = useState('');

  const fetchDrives = useCallback(async () => {
    try {
      const snap = await getDocs(collection(db, 'placements'));
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setDrives(data);
    } catch (err) {
      console.error("Placements fetch error:", err);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchDrives(); }, [fetchDrives]);

  const handlePost = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'placements'), {
        company, role, type, location, ctc, deadline, description,
        postedBy: userData.name,
        createdAt: new Date().toISOString()
      });
      setCompany(''); setRole(''); setLocation(''); setCtc(''); setDeadline(''); setDescription('');
      setShowForm(false);
      fetchDrives();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this placement drive?')) return;
    try {
      await deleteDoc(doc(db, 'placements', id));
      fetchDrives();
    } catch (err) { console.error(err); }
  };

  const typeColors = {
    'Full Time': 'bg-green-100 text-green-800',
    'Internship': 'bg-blue-100 text-blue-800',
    'Part Time': 'bg-amber-100 text-amber-800',
    'Research': 'bg-purple-100 text-purple-800'
  };

  if (loading) return <div className="p-8 text-slate-500">Loading placements...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><FiBriefcase className="text-primary" /> Placements & Internships</h1>
          <p className="text-slate-500 mt-1">Recruitment drives, internships, and opportunities.</p>
        </div>
        {isOfficer && !showForm && (
          <button onClick={() => setShowForm(true)} className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors">
            <FiPlus /> Post Drive
          </button>
        )}
      </div>

      {showForm && isOfficer && (
        <div className="card p-6 border-l-4 border-l-primary">
          <h2 className="text-lg font-bold mb-4">Post New Placement Drive</h2>
          <form onSubmit={handlePost} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Company Name</label>
                <input required value={company} onChange={e => setCompany(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="e.g. Google, Infosys" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Role / Position</label>
                <input required value={role} onChange={e => setRole(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="e.g. Software Engineer" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                <select value={type} onChange={e => setType(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none bg-white">
                  {TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
                <input value={location} onChange={e => setLocation(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="e.g. Hyderabad / Remote" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">CTC / Stipend (₹)</label>
                <input value={ctc} onChange={e => setCtc(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="e.g. 12 LPA / 15,000/month" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Application Deadline</label>
                <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Description / Eligibility</label>
              <textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none resize-none" placeholder="Eligibility criteria, skills required, etc." />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-blue-700">Post Drive</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {drives.length === 0 && <p className="col-span-2 text-center text-slate-500 italic p-10">No placement drives posted yet.</p>}
        {drives.map(drive => (
          <div key={drive.id} className="card p-5 border-l-4 border-l-primary hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="text-lg font-black text-slate-900">{drive.company}</h3>
                <p className="text-sm font-bold text-primary">{drive.role}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={clsx('text-xs font-bold px-2 py-1 rounded-full', typeColors[drive.type] || 'bg-slate-100 text-slate-600')}>{drive.type}</span>
                {isOfficer && <button onClick={() => handleDelete(drive.id)} className="p-1 text-slate-400 hover:text-red-600 transition-colors rounded"><FiTrash2 size={14} /></button>}
              </div>
            </div>
            {drive.description && <p className="text-sm text-slate-600 mb-3 leading-relaxed">{drive.description}</p>}
            <div className="flex flex-wrap gap-3 text-xs text-slate-500 font-semibold mt-3 pt-3 border-t border-slate-100">
              {drive.location && <span className="flex items-center gap-1"><FiMapPin size={11} /> {drive.location}</span>}
              {drive.ctc && <span className="flex items-center gap-1">₹ {drive.ctc}</span>}
              {drive.deadline && <span className="flex items-center gap-1"><FiCalendar size={11} /> Apply by: {new Date(drive.deadline).toLocaleDateString()}</span>}
            </div>
            <p className="text-[10px] text-slate-400 mt-2">Posted by {drive.postedBy}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
