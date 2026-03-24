import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { FiUser, FiMail, FiPhone, FiBook } from 'react-icons/fi';

export default function Profile() {
  const { userData } = useAuth();
  
  if (!userData) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="pb-4 border-b border-card-border">
        <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
      </div>
      <div className="card p-8 flex flex-col items-center border-t-4 border-primary">
        <div className="w-24 h-24 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-4xl font-bold mb-4 shadow-sm">
          {userData.name?.charAt(0) || 'S'}
        </div>
        <h2 className="text-2xl font-bold text-slate-900">{userData.name}</h2>
        <p className="text-sm font-medium text-slate-500 uppercase tracking-widest mt-1 mb-6">
          {userData.role}
        </p>
        
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div className="bg-slate-50 p-4 rounded-lg flex items-center gap-4">
            <FiMail className="text-xl text-slate-400" />
            <div>
              <p className="text-xs text-slate-500 font-medium">Email Address</p>
              <p className="text-slate-900 font-medium">{userData.email}</p>
            </div>
          </div>
          <div className="bg-slate-50 p-4 rounded-lg flex items-center gap-4">
            <FiPhone className="text-xl text-slate-400" />
            <div>
              <p className="text-xs text-slate-500 font-medium">Phone Number</p>
              <p className="text-slate-900 font-medium">{userData.phone || 'N/A'}</p>
            </div>
          </div>
          <div className="bg-slate-50 p-4 rounded-lg flex items-center gap-4 md:col-span-2">
            <FiBook className="text-xl text-slate-400" />
            <div>
              <p className="text-xs text-slate-500 font-medium">Department</p>
              <p className="text-slate-900 font-medium">{userData.department || 'N/A'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
