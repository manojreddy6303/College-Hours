import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiTruck, FiMapPin, FiClock, FiUser, FiPhone } from 'react-icons/fi';

export default function Transport() {
  const { userData } = useAuth();
  const [routes, setRoutes] = useState([]);
  const [staffMap, setStaffMap] = useState({});
  const [loading, setLoading] = useState(true);

  // Fetch all users for driver/incharge lookups
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const snap = await getDocs(collection(db, 'users'));
        const map = {};
        snap.docs.forEach(d => { const u = d.data(); map[u.uid] = u; });
        setStaffMap(map);
      } catch (err) { console.error("Users fetch error:", err); }
    };
    fetchUsers();
  }, []);

  // Real-time listener for transport routes
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'transportRoutes'), (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => (a.routeNumber || '').localeCompare(b.routeNumber || '', undefined, { numeric: true }));
      setRoutes(data);
      setLoading(false);
    }, (err) => { console.error("Transport routes error:", err); setLoading(false); });
    return unsub;
  }, []);

  if (loading) return <div className="p-8 text-slate-500">Loading transport routes...</div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="pb-4 border-b border-card-border">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><FiTruck className="text-primary" /> Transport Routes</h1>
        <p className="text-slate-500 mt-1">View bus routes, timings, and assigned staff details.</p>
      </div>

      {routes.length === 0 && (
        <div className="card p-10 text-center text-slate-500 italic">No transport routes available yet.</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {routes.map(route => {
          const driver = route.driverStaffId ? staffMap[route.driverStaffId] : null;
          const incharge = route.busInchargeStaffId ? staffMap[route.busInchargeStaffId] : null;
          return (
            <div key={route.id} className="card border-l-4 border-l-primary overflow-hidden hover:shadow-lg transition-shadow">
              {/* Route Header */}
              <div className="p-5 bg-gradient-to-r from-blue-50 to-white border-b border-slate-100">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-lg font-black text-slate-900">{route.routeNumber || 'Route'}</h3>
                    <p className="text-sm font-semibold text-primary">{route.routeName || 'Unnamed Route'}</p>
                  </div>
                  <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-black uppercase tracking-wider">
                    🚍 {route.busNumber || 'N/A'}
                  </span>
                </div>
              </div>

              {/* Route Details */}
              <div className="p-5 space-y-4">
                {/* Stops */}
                <div className="flex items-start gap-2">
                  <FiMapPin size={16} className="text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">Stops</p>
                    <p className="text-sm font-medium text-slate-700">
                      {Array.isArray(route.stops) ? route.stops.join(' → ') : (route.stops || 'Not specified')}
                    </p>
                  </div>
                </div>

                {/* Timings */}
                <div className="flex items-start gap-2">
                  <FiClock size={16} className="text-amber-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">Timings</p>
                    <p className="text-sm font-medium text-slate-700">
                      Departure: <span className="font-bold text-slate-900">{route.departureTime || 'N/A'}</span>
                      {' '} • {' '}
                      Arrival: <span className="font-bold text-slate-900">{route.arrivalTime || 'N/A'}</span>
                    </p>
                  </div>
                </div>

                {/* Divider */}
                <hr className="border-slate-100" />

                {/* Staff Section */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Driver */}
                  <div className="bg-green-50 border border-green-100 rounded-xl p-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-green-700 mb-2">👤 Driver</p>
                    {driver ? (
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <FiUser size={13} className="text-green-600" />
                          <span className="text-sm font-bold text-slate-900">{driver.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <FiPhone size={13} className="text-green-600" />
                          <span className="text-sm font-medium text-slate-600">{driver.phone || 'N/A'}</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">Not yet assigned</p>
                    )}
                  </div>

                  {/* Bus Incharge */}
                  <div className="bg-purple-50 border border-purple-100 rounded-xl p-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-purple-700 mb-2">👤 Bus Incharge</p>
                    {incharge ? (
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <FiUser size={13} className="text-purple-600" />
                          <span className="text-sm font-bold text-slate-900">{incharge.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <FiPhone size={13} className="text-purple-600" />
                          <span className="text-sm font-medium text-slate-600">{incharge.phone || 'N/A'}</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">Not yet assigned</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
