import React, { useState, useEffect, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';
import { FiMap, FiPlus, FiEdit2, FiTrash2, FiTruck, FiUser } from 'react-icons/fi';

export default function TransportManagement() {
  const [routes, setRoutes] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);

  const [form, setForm] = useState({
    routeNumber: '', routeName: '', stops: '', departureTime: '', arrivalTime: '',
    busNumber: '', driverStaffId: '', busInchargeStaffId: ''
  });

  const fetchData = useCallback(async () => {
    try {
      const [routesSnap, usersSnap] = await Promise.all([
        getDocs(collection(db, 'transportRoutes')),
        getDocs(collection(db, 'users'))
      ]);
      setRoutes(routesSnap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.routeNumber || '').localeCompare(b.routeNumber || '', undefined, { numeric: true })));
      setUsers(usersSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) { console.error("Transport fetch error:", err); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const drivers = users.filter(u => u.role === 'staff' && u.subRole === 'driver_staff');
  const busIncharges = users.filter(u => u.role === 'staff' && u.subRole === 'bus_incharge_staff');
  const userMap = {};
  users.forEach(u => { userMap[u.uid] = u; });

  const resetForm = () => {
    setForm({ routeNumber: '', routeName: '', stops: '', departureTime: '', arrivalTime: '', busNumber: '', driverStaffId: '', busInchargeStaffId: '' });
    setEditId(null);
    setShowForm(false);
  };

  const handleEdit = (route) => {
    setForm({
      routeNumber: route.routeNumber || '',
      routeName: route.routeName || '',
      stops: Array.isArray(route.stops) ? route.stops.join(', ') : (route.stops || ''),
      departureTime: route.departureTime || '',
      arrivalTime: route.arrivalTime || '',
      busNumber: route.busNumber || '',
      driverStaffId: route.driverStaffId || '',
      busInchargeStaffId: route.busInchargeStaffId || ''
    });
    setEditId(route.id);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = {
      routeNumber: form.routeNumber,
      routeName: form.routeName,
      stops: form.stops.split(',').map(s => s.trim()).filter(Boolean),
      departureTime: form.departureTime,
      arrivalTime: form.arrivalTime,
      busNumber: form.busNumber,
      driverStaffId: form.driverStaffId || null,
      busInchargeStaffId: form.busInchargeStaffId || null,
    };
    try {
      if (editId) {
        await updateDoc(doc(db, 'transportRoutes', editId), data);
      } else {
        await addDoc(collection(db, 'transportRoutes'), { ...data, createdAt: new Date() });
      }
      resetForm();
      fetchData();
    } catch (err) { console.error("Transport save error:", err); }
  };

  const handleDelete = async (id) => {
    try {
      await deleteDoc(doc(db, 'transportRoutes', id));
      fetchData();
    } catch (err) { console.error(err); }
  };

  if (loading) return <div className="p-8 text-slate-500">Loading transport management...</div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><FiMap className="text-primary" /> Transport Management</h1>
          <p className="text-slate-500 mt-1">Manage bus routes and assign driver & incharge staff.</p>
        </div>
        {!showForm && (
          <button onClick={() => { resetForm(); setShowForm(true); }}
            className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors shadow-sm">
            <FiPlus /> Add Route
          </button>
        )}
      </div>

      {/* Form */}
      {showForm && (
        <div className="card p-6 border-l-4 border-l-primary animate-in fade-in slide-in-from-top-4 bg-white shadow-sm">
          <h2 className="text-lg font-bold mb-4">{editId ? 'Edit Route' : 'Add New Route'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Route Number</label>
                <input type="text" required value={form.routeNumber} onChange={e => setForm({ ...form, routeNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="Route 1" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Route Name</label>
                <input type="text" required value={form.routeName} onChange={e => setForm({ ...form, routeName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="Kukatpally → College" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Stops (comma separated)</label>
              <input type="text" required value={form.stops} onChange={e => setForm({ ...form, stops: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="Kukatpally, KPHB, Miyapur, College" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Departure Time</label>
                <input type="text" required value={form.departureTime} onChange={e => setForm({ ...form, departureTime: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="07:30 AM" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Arrival Time</label>
                <input type="text" required value={form.arrivalTime} onChange={e => setForm({ ...form, arrivalTime: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="08:45 AM" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Bus Number</label>
                <input type="text" required value={form.busNumber} onChange={e => setForm({ ...form, busNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" placeholder="TS 09 PA 1234" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Assign Driver</label>
                <select value={form.driverStaffId} onChange={e => setForm({ ...form, driverStaffId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none bg-white">
                  <option value="">— None —</option>
                  {drivers.map(d => <option key={d.uid} value={d.uid}>{d.name} ({d.email})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Assign Bus Incharge</label>
                <select value={form.busInchargeStaffId} onChange={e => setForm({ ...form, busInchargeStaffId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none bg-white">
                  <option value="">— None —</option>
                  {busIncharges.map(d => <option key={d.uid} value={d.uid}>{d.name} ({d.email})</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={resetForm} className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-bold transition-colors">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-slate-800 transition-colors shadow">
                {editId ? 'Update Route' : 'Create Route'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Routes Table */}
      <div className="card overflow-hidden border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-bold">Route</th>
                <th className="px-5 py-3 font-bold">Route Name</th>
                <th className="px-5 py-3 font-bold">Bus No.</th>
                <th className="px-5 py-3 font-bold">Driver</th>
                <th className="px-5 py-3 font-bold">Bus Incharge</th>
                <th className="px-5 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {routes.length === 0 && (
                <tr><td colSpan="6" className="p-10 text-center text-slate-500 italic">No routes added yet.</td></tr>
              )}
              {routes.map(route => {
                const driver = route.driverStaffId ? userMap[route.driverStaffId] : null;
                const incharge = route.busInchargeStaffId ? userMap[route.busInchargeStaffId] : null;
                return (
                  <tr key={route.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 font-black text-slate-900">{route.routeNumber || 'N/A'}</td>
                    <td className="px-5 py-3 font-medium text-primary">{route.routeName || 'N/A'}</td>
                    <td className="px-5 py-3"><span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-xs font-bold">{route.busNumber || 'N/A'}</span></td>
                    <td className="px-5 py-3">
                      {driver ? (
                        <div className="flex items-center gap-1.5"><FiUser size={12} className="text-green-600" /><span className="font-medium">{driver.name}</span></div>
                      ) : <span className="text-xs text-slate-400 italic">Not assigned</span>}
                    </td>
                    <td className="px-5 py-3">
                      {incharge ? (
                        <div className="flex items-center gap-1.5"><FiUser size={12} className="text-purple-600" /><span className="font-medium">{incharge.name}</span></div>
                      ) : <span className="text-xs text-slate-400 italic">Not assigned</span>}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center gap-1.5 justify-end">
                        <button onClick={() => handleEdit(route)} className="p-1.5 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors" title="Edit"><FiEdit2 size={14} /></button>
                        <button onClick={() => handleDelete(route.id)} className="p-1.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors" title="Delete"><FiTrash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
