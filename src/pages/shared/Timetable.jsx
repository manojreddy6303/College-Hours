import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, updateDoc, doc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiPlus, FiTrash2, FiEdit2, FiClock } from 'react-icons/fi';
import { clsx } from 'clsx';

export default function Timetable() {
  const { userData } = useAuth();
  const [timetable, setTimetable] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [day, setDay] = useState('Monday');
  const [subject, setSubject] = useState('');
  const [facultyName, setFacultyName] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [room, setRoom] = useState('');
  const [department, setDepartment] = useState('Computer Science');

  const isTimetableStaff = userData?.role === 'staff' && userData?.subRole === 'timetable_staff';

  useEffect(() => {
    // Fetch all timetable records
    const q = query(collection(db, 'timetable'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTimetable(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const openForm = (tb = null) => {
    if (tb) {
       setEditingId(tb.id);
       setDay(tb.day);
       setSubject(tb.subject);
       setFacultyName(tb.facultyName);
       setStartTime(tb.startTime);
       setEndTime(tb.endTime);
       setRoom(tb.room);
       setDepartment(tb.department);
    } else {
       setEditingId(null);
       setSubject(''); setFacultyName(''); setStartTime(''); setEndTime(''); setRoom(''); setDepartment('Computer Science');
    }
    setShowForm(true);
  };

  const closeForm = () => {
     setShowForm(false);
     setEditingId(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
         await updateDoc(doc(db, 'timetable', editingId), {
            day, subject, facultyName, startTime, endTime, room, department,
            updatedAt: serverTimestamp()
         });
      } else {
         await addDoc(collection(db, 'timetable'), {
            day, subject, facultyName, startTime, endTime, room, department,
            createdAt: serverTimestamp()
         });
      }
      closeForm();
    } catch (err) {
      console.error("Error saving timetable entry:", err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Delete this schedule?")) {
      await deleteDoc(doc(db, 'timetable', id));
    }
  };

  if (loading) return <div>Loading...</div>;

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  
  // Create a unique sorted list of time slots
  const timeSlots = Array.from(new Set(timetable.map(t => `${t.startTime}-${t.endTime}`)))
     .sort((a, b) => a.localeCompare(b));

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border flex-wrap gap-4">
        <div>
           <h1 className="text-2xl font-bold text-slate-900">Class Timetable</h1>
           <p className="text-slate-500 mt-1">Weekly schedule across all departments.</p>
        </div>
        {isTimetableStaff && !showForm && (
          <button 
            onClick={() => openForm()}
            className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors shadow-sm"
          >
            <FiPlus /> Add Schedule
          </button>
        )}
      </div>

      {showForm && isTimetableStaff && (
        <div className="card p-6 border-l-4 border-l-primary animate-in fade-in slide-in-from-top-4 shadow-sm bg-white">
          <h2 className="text-lg font-bold mb-4">{editingId ? 'Edit Schedule' : 'New Schedule'}</h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Department/Course</label>
                <input type="text" required placeholder="e.g. Computer Science" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={department} onChange={e => setDepartment(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Day</label>
                <select className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none bg-white" value={day} onChange={e => setDay(e.target.value)}>
                  {days.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Subject</label>
                <input type="text" required placeholder="e.g. Data Structures" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={subject} onChange={e => setSubject(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Faculty Name</label>
                <input type="text" required placeholder="e.g. Dr. Smith" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={facultyName} onChange={e => setFacultyName(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Start Time</label>
                <input type="time" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={startTime} onChange={e => setStartTime(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">End Time</label>
                <input type="time" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={endTime} onChange={e => setEndTime(e.target.value)} />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium mb-1">Room/Location</label>
                <input type="text" required placeholder="e.g. Block A, Room 101" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={room} onChange={e => setRoom(e.target.value)} />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 mt-2">
              <button type="button" onClick={closeForm} className="px-5 py-2 text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg text-sm font-bold transition-colors">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors shadow">{editingId ? 'Save Changes' : 'Add to Schedule'}</button>
            </div>
          </form>
        </div>
      )}

      {timetable.length === 0 ? (
        <div className="p-12 text-center text-slate-500 card border-dashed bg-slate-50">No timetable records have been added yet.</div>
      ) : (
        <div className="card overflow-hidden border border-slate-200 shadow-sm bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap table-fixed min-w-[1000px]">
              <thead className="bg-slate-800 text-white">
                <tr>
                  <th className="w-32 px-4 py-4 font-bold text-center border-r border-slate-700"><FiClock className="inline mr-2"/>Time</th>
                  {days.map(d => (
                     <th key={d} className="px-4 py-4 font-bold text-center border-r border-slate-700 last:border-0 w-1/6">{d}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {timeSlots.map(slot => {
                  const [slotStart, slotEnd] = slot.split('-');
                  // Group classes by day for this time slot
                  return (
                    <tr key={slot} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-4 border-r border-slate-200 bg-slate-50 text-center font-bold text-slate-700 whitespace-pre-wrap">
                         {`${slotStart}\n|\n${slotEnd}`}
                      </td>
                      {days.map(d => {
                         const classesForSlotAndDay = timetable.filter(t => t.day === d && t.startTime === slotStart && t.endTime === slotEnd);
                         return (
                            <td key={`${slot}-${d}`} className="px-2 py-2 border-r border-slate-200 last:border-0 align-top">
                               {classesForSlotAndDay.length === 0 ? (
                                  <div className="h-full w-full min-h-[80px] flex items-center justify-center text-slate-300 text-xs italic">-</div>
                               ) : (
                                  <div className="flex flex-col gap-2">
                                     {classesForSlotAndDay.map(c => (
                                        <div key={c.id} className="bg-white border rounded-lg p-3 shadow-sm relative group overflow-hidden">
                                           <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                                           {isTimetableStaff && (
                                              <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white border shadow-sm rounded">
                                                <button onClick={() => openForm(c)} className="p-1.5 text-slate-500 hover:text-blue-600 bg-slate-50 hover:bg-blue-50"><FiEdit2 size={12}/></button>
                                                <button onClick={() => handleDelete(c.id)} className="p-1.5 text-slate-500 hover:text-red-600 bg-slate-50 hover:bg-red-50"><FiTrash2 size={12}/></button>
                                              </div>
                                           )}
                                           <div className="font-bold text-slate-900 text-[13px] leading-tight mb-1 truncate" title={c.subject}>{c.subject}</div>
                                           <div className="text-[11px] text-slate-600 mb-0.5 truncate bg-slate-100 w-fit px-1.5 rounded" title={c.room}>{c.room}</div>
                                           <div className="text-[11px] text-indigo-700 font-medium truncate" title={c.facultyName}>{c.facultyName}</div>
                                           <div className="text-[10px] text-slate-400 mt-2 border-t pt-1 truncate">{c.department}</div>
                                        </div>
                                     ))}
                                  </div>
                               )}
                            </td>
                         );
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
