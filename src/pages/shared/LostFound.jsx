import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, updateDoc, doc, deleteDoc, serverTimestamp, orderBy, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiPlus, FiBox, FiCheckCircle, FiMapPin, FiPhone, FiTrash2, FiCheck, FiFilter } from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';
import { clsx } from 'clsx';

export default function LostFound() {
  const { userData } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Status Filter
  const [statusFilter, setStatusFilter] = useState('All');
  
  // Form State
  const [showForm, setShowForm] = useState(false);
  const [itemName, setItemName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('lost');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('');
  const [contactInfo, setContactInfo] = useState('');

  // Staff action state
  const [staffNote, setStaffNote] = useState({});

  const isStaff = userData?.role === 'staff' && userData?.subRole === 'lost_found_staff';

  useEffect(() => {
    const q = query(collection(db, 'lostFound'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setItems(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handlePost = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'lostFound'), {
        itemName, description, category, location, date, contactInfo,
        status: category, // starts as 'lost' or 'found'
        postedBy: userData.name,
        postedByUid: userData.uid,
        createdAt: serverTimestamp()
      });
      setShowForm(false);
      setItemName(''); setDescription(''); setLocation(''); setDate(''); setContactInfo('');
    } catch (err) {
      console.error("Error adding post:", err);
    }
  };

  const handleMarkClaimed = async (id) => {
    try {
      const updateData = { status: 'claimed' };
      if (staffNote[id]) {
         updateData.staffNote = staffNote[id];
      }
      await updateDoc(doc(db, 'lostFound', id), updateData);
      setStaffNote({...staffNote, [id]: ''}); // clear the note
    } catch (err) {
      console.error("Error updating status:", err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to permanently delete this post?")) {
      await deleteDoc(doc(db, 'lostFound', id));
    }
  };

  const filteredItems = items.filter(item => {
    if (statusFilter === 'All') return true;
    return item.status.toLowerCase() === statusFilter.toLowerCase();
  });

  const getStatusBadge = (status) => {
    if (status === 'lost') return 'bg-red-100 text-red-700';
    if (status === 'found') return 'bg-blue-100 text-blue-700';
    return 'bg-emerald-100 text-emerald-700';
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Lost and Found</h1>
          <p className="text-slate-500 mt-1">Report lost items or post items you've found.</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center bg-slate-100 rounded-lg p-1 border border-slate-200">
             {['All', 'Lost', 'Found', 'Claimed'].map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={clsx(
                    "px-4 py-1.5 rounded-md text-sm font-semibold transition-colors",
                    statusFilter === s ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"
                  )}
                >
                  {s}
                </button>
             ))}
          </div>
          
          {!showForm && userData && (
            <button 
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors shadow-sm whitespace-nowrap"
            >
              <FiPlus /> New Post
            </button>
          )}
        </div>
      </div>

      {showForm && (
        <div className="card p-6 border-l-4 border-l-primary animate-in fade-in slide-in-from-top-4 shadow-sm bg-white">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2 border-b pb-2"><FiBox className="text-primary"/> Create New Post</h2>
          <form onSubmit={handlePost} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Type</label>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setCategory('lost')} className={clsx("flex-1 py-2 text-sm font-bold rounded-lg border", category === 'lost' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-white border-slate-300 text-slate-500 hover:bg-slate-50')}>Lost Item</button>
                  <button type="button" onClick={() => setCategory('found')} className={clsx("flex-1 py-2 text-sm font-bold rounded-lg border", category === 'found' ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-300 text-slate-500 hover:bg-slate-50')}>Found Item</button>
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1">Item Name</label>
                <input type="text" required placeholder="Short descriptive name" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={itemName} onChange={e => setItemName(e.target.value)} />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Date</label>
                <input type="date" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={date} onChange={e => setDate(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Location Lost/Found</label>
                <input type="text" required placeholder="e.g. Library 2nd Floor" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={location} onChange={e => setLocation(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Contact Details</label>
                <input type="text" required placeholder="Phone or Room/Block" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={contactInfo} onChange={e => setContactInfo(e.target.value)} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea required rows="2" placeholder="Describe the item (color, brand, distinguishing marks)..." className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={description} onChange={e => setDescription(e.target.value)}></textarea>
            </div>
            
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 text-slate-600 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg text-sm font-bold transition-colors">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-slate-900 shadow text-white rounded-lg text-sm font-bold hover:bg-slate-800 transition-colors">Post Item</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredItems.length === 0 && (
          <div className="p-10 text-center text-slate-500 card col-span-full border-dashed">No items found matching the selected filter.</div>
        )}
        {filteredItems.map(item => (
          <div key={item.id} className={clsx("card flex flex-col relative overflow-hidden transition-all", item.status === 'claimed' ? "opacity-75 bg-slate-50" : "bg-white hover:shadow-md")}>
            <div className={clsx("absolute top-0 right-0 py-1.5 px-4 text-[10px] font-black uppercase rounded-bl-xl z-10 border-b border-l", getStatusBadge(item.status))}>
              {item.status}
            </div>
            
            <div className="p-6 flex-1">
              <h3 className="text-xl font-bold text-slate-900 mt-2 mb-2 line-clamp-1" title={item.itemName}>{item.itemName}</h3>
              <p className="text-sm text-slate-600 mb-5 whitespace-pre-wrap line-clamp-3 min-h-[60px]">{item.description}</p>
              
              <div className="space-y-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
                <div className="flex items-center gap-3 text-sm text-slate-700">
                   <div className="bg-white p-1.5 shadow-sm rounded border text-slate-500"><FiMapPin /></div> 
                   <span className="font-medium">{item.location} <span className="text-slate-400 font-normal">({item.date})</span></span>
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-700">
                   <div className="bg-white p-1.5 shadow-sm rounded border text-slate-500"><FiPhone /></div> 
                   <span className="font-medium bg-blue-50 px-2 py-0.5 rounded text-blue-700">{item.contactInfo}</span>
                </div>
              </div>
            </div>
            
            <div className="px-6 py-4 bg-slate-50 border-t border-card-border flex flex-col gap-3">
              <div className="flex justify-between items-center text-xs">
                 <span className="text-slate-500 font-medium">By {item.postedBy}</span>
                 <span className="text-slate-400">{item.createdAt?.toDate ? formatDistanceToNow(item.createdAt.toDate(), { addSuffix: true }) : ''}</span>
              </div>
              
              {/* Staff Logic */}
              {(isStaff || userData?.uid === item.postedByUid) && item.status !== 'claimed' && (
                <div className="pt-3 border-t border-slate-200 mt-1 flex flex-col gap-2">
                  {isStaff && (
                    <input 
                      type="text" 
                      placeholder="Add resolution note (optional)"
                      className="text-xs px-2 py-1.5 rounded border border-slate-300 w-full outline-none focus:ring-1 focus:ring-emerald-500"
                      value={staffNote[item.id] || ''}
                      onChange={(e) => setStaffNote({...staffNote, [item.id]: e.target.value})}
                    />
                  )}
                  <div className="flex items-center justify-between">
                     <button 
                       onClick={() => handleMarkClaimed(item.id)}
                       className="font-bold text-[10px] uppercase text-emerald-700 hover:text-emerald-800 bg-emerald-100 hover:bg-emerald-200 px-3 py-1.5 rounded-md transition-colors flex items-center gap-1 w-fit"
                     >
                       <FiCheck size={12}/> Mark Claimed
                     </button>
                     
                     {isStaff && (
                        <button onClick={() => handleDelete(item.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"><FiTrash2 size={14} /></button>
                     )}
                  </div>
                </div>
              )}

              {/* Resolution Note display */}
              {item.status === 'claimed' && item.staffNote && (
                 <div className="text-xs text-emerald-700 bg-emerald-50 p-2 rounded border border-emerald-100 font-medium mt-2">
                    Note: {item.staffNote}
                 </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
