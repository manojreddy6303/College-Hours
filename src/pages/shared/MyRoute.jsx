import React, { useState, useEffect } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiTruck, FiMapPin, FiClock, FiInfo } from 'react-icons/fi';

export default function MyRoute() {
  const { userData } = useAuth();
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userData?.uid) return;
    const unsub = onSnapshot(collection(db, 'transportRoutes'), (snap) => {
      const allRoutes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      // Find route where this user is driver or bus incharge
      const myRoute = allRoutes.find(
        r => r.driverStaffId === userData.uid || r.busInchargeStaffId === userData.uid
      );
      setRoute(myRoute || null);
      setLoading(false);
    }, (err) => { console.error("My route error:", err); setLoading(false); });
    return unsub;
  }, [userData]);

  if (loading) return <div className="p-8 text-slate-500">Loading your route...</div>;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="pb-4 border-b border-card-border">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><FiTruck className="text-primary" /> My Route</h1>
        <p className="text-slate-500 mt-1">Your assigned bus route details.</p>
      </div>

      {!route ? (
        <div className="card p-8 text-center border-l-4 border-l-amber-500">
          <FiInfo size={32} className="text-amber-500 mx-auto mb-3" />
          <p className="text-slate-700 font-semibold">You have not been assigned to a route yet.</p>
          <p className="text-sm text-slate-500 mt-1">Please contact the administrator.</p>
        </div>
      ) : (
        <div className="card overflow-hidden border-l-4 border-l-primary">
          <div className="p-6 bg-gradient-to-r from-blue-50 to-white border-b border-slate-100">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-xl font-black text-slate-900">{route.routeNumber || 'Route'}</h3>
                <p className="text-sm font-semibold text-primary">{route.routeName || 'Unnamed Route'}</p>
              </div>
              <span className="px-4 py-1.5 bg-blue-100 text-blue-800 rounded-full text-sm font-black uppercase tracking-wider">
                🚍 {route.busNumber || 'N/A'}
              </span>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3">
              <FiMapPin size={18} className="text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Stops</p>
                <p className="text-base font-medium text-slate-700">
                  {Array.isArray(route.stops) ? route.stops.join(' → ') : (route.stops || 'Not specified')}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <FiClock size={18} className="text-amber-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Timings</p>
                <div className="grid grid-cols-2 gap-4 mt-1">
                  <div className="bg-green-50 border border-green-100 rounded-lg p-3 text-center">
                    <p className="text-[10px] font-bold uppercase text-green-600">Departure</p>
                    <p className="text-lg font-black text-slate-900">{route.departureTime || 'N/A'}</p>
                  </div>
                  <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-center">
                    <p className="text-[10px] font-bold uppercase text-blue-600">Arrival</p>
                    <p className="text-lg font-black text-slate-900">{route.arrivalTime || 'N/A'}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Your Role</p>
              <p className="text-sm font-black text-primary uppercase">
                {route.driverStaffId === userData?.uid ? 'Driver' : 'Bus Incharge'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
