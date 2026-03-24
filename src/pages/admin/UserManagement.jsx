import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { FiUsers, FiUserCheck, FiBriefcase, FiAperture, FiTrash2 } from 'react-icons/fi';

// Sub-roles per primary role
const FACULTY_SUB_ROLES = ['hod', 'dept_attendance_incharge', 'placement_officer', 'research_faculty'];
const STUDENT_SUB_ROLES = ['student_council', 'class_representative', 'sports_captain', 'cultural_head', 'nss_volunteer'];
const STAFF_SUB_ROLES = ['placement_staff', 'administrative_staff', 'driver_staff', 'bus_incharge_staff'];

const getSubRoleOptions = (role) => {
  if (role === 'faculty') return FACULTY_SUB_ROLES;
  if (role === 'student') return STUDENT_SUB_ROLES;
  if (role === 'staff') return STAFF_SUB_ROLES;
  return [];
};

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, student: 0, faculty: 0, staff: 0 });
  const [filterRole, setFilterRole] = useState('all');

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, 'users'));
      const usersData = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      usersData.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      setUsers(usersData);
      
      const st = { total: usersData.length, student: 0, faculty: 0, staff: 0 };
      usersData.forEach(u => {
        if (u.role === 'student') st.student++;
        if (u.role === 'faculty') st.faculty++;
        if (u.role === 'staff') st.staff++;
      });
      setStats(st);
    } catch (error) {
      console.error("Error fetching users:", error);
    }
    setLoading(false);
  };

  const handleSubRoleUpdate = async (userId, newSubRole) => {
    try {
      await updateDoc(doc(db, 'users', userId), { subRole: newSubRole || null });
      fetchUsers();
    } catch (error) {
      console.error("Error updating subRole:", error);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Delete this user record? They will lose dashboard access.")) return;
    try {
      await deleteDoc(doc(db, 'users', userId));
      fetchUsers();
    } catch (error) {
      console.error("Error deleting user:", error);
    }
  };

  const filteredUsers = filterRole === 'all' ? users : users.filter(u => u.role === filterRole);

  const roleColors = {
    admin: 'bg-red-100 text-red-800',
    faculty: 'bg-green-100 text-green-800',
    student: 'bg-blue-100 text-blue-800',
    staff: 'bg-amber-100 text-amber-800'
  };

  if (loading) return <div className="p-8 text-slate-500 text-center">Loading users...</div>;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
          <p className="text-slate-500 mt-1">Assign sub-roles and manage registered accounts.</p>
        </div>
      </div>
      
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5 flex items-center justify-between border-l-4 border-slate-800">
          <div>
            <p className="text-sm font-semibold text-slate-500 mb-1">Total Users</p>
            <h3 className="text-3xl font-black text-slate-900">{stats.total}</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
            <FiUsers size={24} />
          </div>
        </div>
        <div className="card p-5 flex items-center justify-between border-l-4 border-primary cursor-pointer hover:bg-blue-50" onClick={() => setFilterRole(filterRole === 'student' ? 'all' : 'student')}>
          <div>
            <p className="text-sm font-semibold text-slate-500 mb-1">Students</p>
            <h3 className="text-3xl font-black text-slate-900">{stats.student}</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
            <FiUserCheck size={24} />
          </div>
        </div>
        <div className="card p-5 flex items-center justify-between border-l-4 border-green-500 cursor-pointer hover:bg-green-50" onClick={() => setFilterRole(filterRole === 'faculty' ? 'all' : 'faculty')}>
          <div>
            <p className="text-sm font-semibold text-slate-500 mb-1">Faculty</p>
            <h3 className="text-3xl font-black text-slate-900">{stats.faculty}</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center text-green-600">
            <FiBriefcase size={24} />
          </div>
        </div>
        <div className="card p-5 flex items-center justify-between border-l-4 border-amber-500 cursor-pointer hover:bg-amber-50" onClick={() => setFilterRole(filterRole === 'staff' ? 'all' : 'staff')}>
          <div>
            <p className="text-sm font-semibold text-slate-500 mb-1">Staff</p>
            <h3 className="text-3xl font-black text-slate-900">{stats.staff}</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
            <FiAperture size={24} />
          </div>
        </div>
      </div>

      {/* Filter Indicator */}
      {filterRole !== 'all' && (
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-600">Showing:</span>
          <span className="px-3 py-1 bg-primary text-white rounded-full text-xs font-bold capitalize">{filterRole}</span>
          <button onClick={() => setFilterRole('all')} className="text-xs text-slate-500 hover:text-slate-800 underline">Clear filter</button>
        </div>
      )}

      {/* Users Table */}
      <div className="card overflow-hidden border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-600 border-b border-card-border">
              <tr>
                <th className="px-6 py-4 font-bold">User</th>
                <th className="px-6 py-4 font-bold">Email</th>
                <th className="px-6 py-4 font-bold">Department</th>
                <th className="px-6 py-4 font-bold">Primary Role</th>
                <th className="px-6 py-4 font-bold">Sub-Role Assignment</th>
                <th className="px-6 py-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border">
              {filteredUsers.map(user => {
                const subRoleOptions = getSubRoleOptions(user.role);
                return (
                  <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center text-sm font-bold shrink-0">
                          {(user.name || 'U')[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{user.name || 'Anonymous'}</p>
                          <p className="text-[10px] font-mono bg-slate-100 px-1 py-0.5 rounded text-slate-500 mt-0.5">{user.id.substring(0, 12)}...</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{user.email}</td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-semibold text-slate-600">{user.department || 'Not assigned'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-black capitalize ${roleColors[user.role] || 'bg-slate-100 text-slate-600'}`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {subRoleOptions.length > 0 ? (
                        <select
                          value={user.subRole || ''}
                          onChange={(e) => handleSubRoleUpdate(user.id, e.target.value)}
                          className={`border rounded-lg px-3 py-1.5 text-xs font-bold outline-none transition-shadow focus:ring-2 focus:ring-primary ${
                            user.role === 'faculty' ? 'bg-green-50 border-green-200 text-green-800' :
                            user.role === 'student' ? 'bg-blue-50 border-blue-200 text-blue-800' :
                            'bg-amber-50 border-amber-200 text-amber-800'
                          }`}
                        >
                          <option value="">— No Sub-Role —</option>
                          {subRoleOptions.map(sr => (
                            <option key={sr} value={sr}>{sr.replace(/_/g, ' ').toUpperCase()}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">N/A</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                        title="Delete user record"
                      >
                        <FiTrash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-12 text-center text-slate-500 italic">No users found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
