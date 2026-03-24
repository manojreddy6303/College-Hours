import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, updateDoc, doc, deleteDoc, serverTimestamp, orderBy, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiPlus, FiTrash2, FiMapPin, FiClock, FiChevronDown, FiChevronUp, FiEdit2, FiPhoneCall } from 'react-icons/fi';
import { clsx } from 'clsx';

export default function Transport() {
  const { userData } = useAuth();
  const [routes, setRoutes] = useState([]);
  const [expandedCards, setExpandedCards] = useState({});
  const [loading, setLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  const [routeNumber, setRouteNumber] = useState('');
  const [routeName, setRouteName] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [busNumber, setBusNumber] = useState('');
  const [fee, setFee] = useState('');
  const [stops, setStops] = useState([{ name: '', time: '' }]); // Array of stop objects

  const isTransportStaff = userData?.role === 'staff' && userData?.subRole === 'transportation_staff';

  useEffect(() => {
    const q = query(collection(db, 'transportation'), orderBy('routeNumber'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRoutes(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const openForm = (rt = null) => {
      if (rt) {
         setEditingId(rt.id);
         setRouteNumber(rt.routeNumber);
         setRouteName(rt.routeName);
         setBusNumber(rt.busNumber);
         setDriverName(rt.driverName);
         setDriverPhone(rt.driverPhone);
         setFee(rt.fee.toString());
         setStops(Array.isArray(rt.stopsArray) && rt.stopsArray.length > 0 ? rt.stopsArray : [{ name: '', time: '' }]);
      } else {
         setEditingId(null);
         setRouteNumber(''); setRouteName(''); setBusNumber(''); setDriverName(''); setDriverPhone(''); setFee('');
         setStops([{ name: '', time: '' }]);
      }
      setShowForm(true);
  };

  const handleAddStop = () => {
     setStops([...stops, { name: '', time: '' }]);
  };
  const handleRemoveStop = (idx) => {
     const newStops = [...stops];
     newStops.splice(idx, 1);
     setStops(newStops);
  };
  const handleStopChange = (idx, field, val) => {
     const newStops = [...stops];
     newStops[idx][field] = val;
     setStops(newStops);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      // Filter out empty stops
      const validStops = stops.filter(s => s.name.trim() !== '');
      
      const payload = {
        routeNumber, routeName, driverName, driverPhone, busNumber, fee: Number(fee),
        stopsArray: validStops
      };

      if (editingId) {
         await updateDoc(doc(db, 'transportation', editingId), {
            ...payload, updatedAt: serverTimestamp(), updatedBy: userData.name
         });
      } else {
         await addDoc(collection(db, 'transportation'), {
           ...payload, createdAt: serverTimestamp(), updatedBy: userData.name
         });
      }
      setShowForm(false);
      setEditingId(null);
    } catch (err) {
      console.error("Error saving route:", err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Delete this transport route permenantly?")) {
      await deleteDoc(doc(db, 'transportation', id));
    }
  };

  const toggleExpand = (id) => {
     setExpandedCards({...expandedCards, [id]: !expandedCards[id]});
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border">
        <div>
           <h1 className="text-2xl font-bold text-slate-900">Transportation Routes</h1>
           <p className="text-slate-500 mt-1">Bus schedules, stops, and driver contacts.</p>
        </div>
        {isTransportStaff && !showForm && (
          <button 
            onClick={() => openForm()}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors shadow-sm"
          >
            <FiPlus /> Add New Route
          </button>
        )}
      </div>

      {showForm && isTransportStaff && (
        <div className="card p-6 border-l-4 border-l-indigo-600 animate-in fade-in slide-in-from-top-4 shadow-sm bg-white">
          <h2 className="text-xl font-bold mb-6 text-slate-800 border-b pb-2">{editingId ? 'Edit Route Details' : 'Design New Route'}</h2>
          <form onSubmit={handleSave} className="space-y-6">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="col-span-1">
                <label className="block text-sm font-bold text-slate-700 mb-1">Route Number</label>
                <input type="text" required placeholder="e.g. 101" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none uppercase font-bold" value={routeNumber} onChange={e => setRouteNumber(e.target.value)} />
              </div>
              <div className="col-span-1 lg:col-span-2">
                <label className="block text-sm font-bold text-slate-700 mb-1">Route Name (Destination)</label>
                <input type="text" required placeholder="e.g. Downtown Express" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none" value={routeName} onChange={e => setRouteName(e.target.value)} />
              </div>
              <div className="col-span-1">
                <label className="block text-sm font-bold text-slate-700 mb-1">Bus Number Plate</label>
                <input type="text" required placeholder="e.g. XX-1234" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none uppercase" value={busNumber} onChange={e => setBusNumber(e.target.value)} />
              </div>
              <div className="col-span-1 lg:col-span-2">
                <label className="block text-sm font-bold text-slate-700 mb-1">Driver Name</label>
                <input type="text" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none" value={driverName} onChange={e => setDriverName(e.target.value)} />
              </div>
              <div className="col-span-1">
                <label className="block text-sm font-bold text-slate-700 mb-1">Driver Phone No.</label>
                <input type="text" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none" value={driverPhone} onChange={e => setDriverPhone(e.target.value)} />
              </div>
              <div className="col-span-1">
                <label className="block text-sm font-bold text-slate-700 mb-1">Semester Fee (₹)</label>
                <input type="number" required min="0" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none" value={fee} onChange={e => setFee(e.target.value)} />
              </div>
            </div>
            
            <div className="bg-white p-4 rounded-xl border border-slate-200">
               <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2"><FiMapPin /> Route Stops & Times</h3>
                  <button type="button" onClick={handleAddStop} className="text-sm font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg hover:bg-indigo-100 transition-colors">Add Stop</button>
               </div>
               
               <div className="space-y-3">
                  {stops.map((stop, index) => (
                     <div key={index} className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">{index + 1}</div>
                        <input type="text" required placeholder="Stop Name (e.g. Central Library)" className="flex-1 px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm" value={stop.name} onChange={e => handleStopChange(index, 'name', e.target.value)} />
                        <input type="time" required className="w-40 px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm" value={stop.time} onChange={e => handleStopChange(index, 'time', e.target.value)} />
                        {stops.length > 1 && (
                           <button type="button" onClick={() => handleRemoveStop(index)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"><FiTrash2 /></button>
                        )}
                     </div>
                  ))}
               </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2.5 text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg text-sm font-bold transition-colors">Cancel</button>
              <button type="submit" className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 transition-colors shadow-sm">{editingId ? 'Save Route Changes' : 'Create Route'}</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {routes.length === 0 && (
          <div className="p-12 text-center text-slate-500 card border border-slate-200 border-dashed bg-slate-50">No transportation routes mapped.</div>
        )}
        {routes.map(route => {
          const isExpanded = expandedCards[route.id];
          const hasStops = Array.isArray(route.stopsArray) && route.stopsArray.length > 0;
          
          return (
          <div key={route.id} className="card overflow-hidden bg-white shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
            
            {/* Top Overview Section */}
            <div className="p-6 cursor-pointer" onClick={() => toggleExpand(route.id)}>
               <div className="flex justify-between items-start mb-4">
                 <div className="flex items-start gap-4">
                   <div className="w-16 h-16 bg-slate-900 border-4 border-indigo-100 text-white rounded-xl flex items-center justify-center font-black text-2xl shadow-sm">
                     {route.routeNumber}
                   </div>
                   <div>
                     <h3 className="text-2xl font-black text-slate-900 tracking-tight">{route.routeName}</h3>
                     <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs font-bold uppercase tracking-wider bg-slate-100 border text-slate-600 px-2 py-0.5 rounded-md">Bus {route.busNumber}</span>
                        {hasStops && (
                           <span className="text-xs font-semibold text-slate-500 flex items-center gap-1"><FiMapPin/> {route.stopsArray.length} Stops along route</span>
                        )}
                     </div>
                   </div>
                 </div>

                 <div className="flex items-center gap-3">
                   {isTransportStaff && (
                      <div className="flex gap-1 mr-4 border-r pr-4 border-slate-200">
                        <button onClick={(e) => {e.stopPropagation(); openForm(route);}} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-transparent hover:border-indigo-200"><FiEdit2 /></button>
                        <button onClick={(e) => {e.stopPropagation(); handleDelete(route.id);}} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-200"><FiTrash2 /></button>
                      </div>
                   )}
                   <button className="w-10 h-10 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors">
                     {isExpanded ? <FiChevronUp size={20}/> : <FiChevronDown size={20}/>}
                   </button>
                 </div>
               </div>

               <div className="flex flex-wrap gap-8 items-center bg-slate-50 p-4 rounded-xl border border-slate-100">
                 <div>
                   <div className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-0.5">Semester Fee</div>
                   <div className="text-lg font-black text-indigo-700">₹{route.fee}</div>
                 </div>
                 <div className="w-px h-8 bg-slate-200"></div>
                 <div>
                   <div className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-0.5">Driver Details</div>
                   <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      {route.driverName} 
                      <a href={`tel:${route.driverPhone}`} onClick={e => e.stopPropagation()} className="font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded text-xs hover:underline flex items-center gap-1"><FiPhoneCall size={10}/>{route.driverPhone}</a>
                   </div>
                 </div>
                 <div className="w-px h-8 bg-slate-200"></div>
                 <div>
                    <div className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-0.5">Schedule Timeline</div>
                    <div className="text-sm font-semibold text-slate-700 flex items-center gap-1">
                       {hasStops ? (
                          <>
                            <span className="bg-slate-200 px-1.5 rounded text-xs">{route.stopsArray[0].time}</span>
                            <span className="text-slate-400">-</span>
                            <span className="bg-slate-200 px-1.5 rounded text-xs">{route.stopsArray[route.stopsArray.length - 1].time}</span>
                          </>
                       ) : <span className="text-slate-400 italic">No timeline mapped</span>}
                    </div>
                 </div>
               </div>
            </div>

            {/* Expandable Stops Array Section */}
            {isExpanded && (
               <div className="border-t border-slate-200 bg-slate-50/50 p-6 animate-in slide-in-from-top-2 duration-200">
                  <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-6 flex items-center gap-2"><FiMapPin className="text-indigo-600"/> Detailed Route Stops</h4>
                  {hasStops ? (
                     <div className="relative border-l-2 border-indigo-200 ml-3 pl-6 space-y-6">
                        {route.stopsArray.map((stop, index) => (
                           <div key={index} className="relative">
                              <div className="absolute -left-[35px] top-0.5 w-4 h-4 rounded-full bg-white border-4 border-indigo-500 shadow-sm"></div>
                              <div className="flex justify-between items-start -mt-1">
                                 <div>
                                    <div className="font-bold text-slate-900 text-base">{stop.name}</div>
                                 </div>
                                 <div className="text-sm font-bold bg-white text-indigo-700 border border-indigo-100 shadow-sm px-3 py-1 rounded-full flex items-center gap-1">
                                    <FiClock size={12}/> {stop.time}
                                 </div>
                              </div>
                           </div>
                        ))}
                     </div>
                  ) : (
                     <div className="text-center p-4 text-slate-400 text-sm">No structured stops configured. {route.stops && `Text fallback: ${route.stops}`}</div>
                  )}
               </div>
            )}
          </div>
        )})}
      </div>
    </div>
  );
}
