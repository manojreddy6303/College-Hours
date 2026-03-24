import React, { useState, useEffect } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiUser, FiMail, FiMapPin, FiPhone, FiBriefcase, FiHash, FiShield, FiCheckCircle } from 'react-icons/fi';
import { clsx } from 'clsx';

export default function Profile() {
  const { userData, user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  useEffect(() => {
    if (userData) {
      setPhone(userData.phone || '');
      setAddress(userData.address || '');
    }
  }, [userData]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    try {
      await updateDoc(doc(db, 'users', userData.uid), {
        phone,
        address
      });
      setSuccess('Profile updated successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error("Error updating profile:", err);
    }
    setLoading(false);
  };

  if (!userData) return <div>Loading...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="pb-4 border-b border-card-border">
        <h1 className="text-2xl font-bold text-slate-900">User Profile</h1>
        <p className="text-slate-500 mt-1">Manage your account information and contact details.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Column: Read-Only Institutional Data */}
        <div className="md:col-span-1 space-y-4">
           <div className="card p-6 flex flex-col items-center text-center">
              <div className="w-24 h-24 bg-primary text-white rounded-full flex items-center justify-center text-4xl font-bold mb-4 shadow-sm">
                 {userData.name ? userData.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <h2 className="text-xl font-bold text-slate-900">{userData.name || 'Anonymous User'}</h2>
              <div className="text-sm font-semibold text-primary uppercase tracking-wide mt-1 bg-blue-50 px-3 py-1 rounded-full border border-blue-100 inline-block">
                {userData.role}
              </div>
           </div>

           <div className="card p-0 overflow-hidden divide-y divide-card-border">
              <div className="p-4 flex items-center gap-3">
                 <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                   <FiMail size={16}/>
                 </div>
                 <div className="flex-1 overflow-hidden">
                   <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Email Address</div>
                   <div className="text-sm font-bold text-slate-800 truncate" title={user?.email}>{user?.email}</div>
                 </div>
              </div>
              <div className="p-4 flex items-center gap-3">
                 <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                   <FiHash size={16}/>
                 </div>
                 <div className="flex-1 overflow-hidden">
                   <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">User UID</div>
                   <div className="text-sm font-mono text-slate-800 truncate" title={userData.uid}>{userData.uid}</div>
                 </div>
              </div>
              {(userData.department || userData.role === 'student') && (
                 <div className="p-4 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                      <FiBriefcase size={16}/>
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Department</div>
                      <div className="text-sm font-bold text-slate-800 truncate">{userData.department || 'Not specified'}</div>
                    </div>
                 </div>
              )}
              {userData.role === 'staff' && userData.subRole && (
                 <div className="p-4 flex items-center gap-3 bg-amber-50/30">
                    <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                      <FiShield size={16}/>
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <div className="text-[10px] font-black uppercase text-amber-600 tracking-wider">Staff Specialization</div>
                      <div className="text-sm font-bold text-amber-800 uppercase line-clamp-2 leading-tight">
                         {userData.subRole.replace('_', ' ')}
                      </div>
                    </div>
                 </div>
              )}
           </div>
        </div>

        {/* Right Column: Editable Contact Information */}
        <div className="md:col-span-2">
           <form onSubmit={handleUpdate} className="card p-6 h-full flex flex-col">
              <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2 border-b pb-3">
                 <FiUser className="text-slate-400" /> Contact Details
              </h3>
              
              <div className="space-y-5 flex-1 p-2">
                 <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                      <FiPhone className="text-slate-400"/> Phone Number
                    </label>
                    <input 
                      type="tel" 
                      placeholder="+1 (555) 000-0000" 
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary outline-none transition-shadow font-medium" 
                      value={phone} 
                      onChange={e => setPhone(e.target.value)} 
                    />
                    <p className="text-xs text-slate-500 mt-1 italic">Will be used for campus emergency notifications.</p>
                 </div>
                 
                 <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                      <FiMapPin className="text-slate-400"/> Residential Address
                    </label>
                    <textarea 
                      rows="4" 
                      placeholder="Street address, City, State, ZIP..." 
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary outline-none transition-shadow font-medium" 
                      value={address} 
                      onChange={e => setAddress(e.target.value)}
                    ></textarea>
                    <p className="text-xs text-slate-500 mt-1 italic">Ensure this is kept up-to-date for administrative records.</p>
                 </div>
              </div>

              {success && (
                 <div className="mb-4 mt-2 px-4 py-3 bg-emerald-50 text-emerald-800 rounded-lg text-sm font-bold flex items-center gap-2 animate-in slide-in-from-bottom-2">
                    <FiCheckCircle size={18}/> {success}
                 </div>
              )}

              <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
                 <button 
                   type="submit" 
                   disabled={loading}
                   className={clsx(
                     "px-6 py-3 rounded-xl text-sm font-bold text-white transition-all shadow-sm",
                     loading ? "bg-slate-400 cursor-not-allowed" : "bg-primary hover:bg-blue-700 hover:shadow"
                   )}
                 >
                   {loading ? 'Saving...' : 'Save Preferences'}
                 </button>
              </div>
           </form>
        </div>
      </div>
    </div>
  );
}
