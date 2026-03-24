import React, { useState, useEffect, useMemo } from 'react';
import { collection, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { FiUsers, FiUserCheck, FiBriefcase, FiAperture, FiTrash2, FiSearch, FiX, FiChevronLeft, FiChevronRight, FiShield, FiUserMinus } from 'react-icons/fi';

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

const formatDate = (ts) => {
  try {
    const d = ts?.toDate?.() || new Date(ts);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-GB');
  } catch { return '—'; }
};

const formatSubRole = (sr) => sr ? sr.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : null;

const ROLE_BADGE = {
  admin: 'bg-red-100 text-red-700 border-red-200',
  faculty: 'bg-green-100 text-green-700 border-green-200',
  student: 'bg-blue-100 text-blue-700 border-blue-200',
  staff: 'bg-amber-100 text-amber-700 border-amber-200'
};

const SUBROLE_BADGE = {
  student: 'bg-blue-50 text-blue-700 border-blue-200',
  faculty: 'bg-green-50 text-green-700 border-green-200',
  staff: 'bg-amber-50 text-amber-700 border-amber-200'
};

const TABS = [
  { key: 'all', label: 'All Users', icon: FiUsers },
  { key: 'student', label: 'Students', icon: FiUserCheck },
  { key: 'faculty', label: 'Faculty', icon: FiBriefcase },
  { key: 'staff', label: 'Staff', icon: FiAperture }
];

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [toast, setToast] = useState(null);

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, 'users'));
      const usersData = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      usersData.sort((a, b) => {
        const da = a.createdAt?.toDate?.() || new Date(a.createdAt || 0);
        const db2 = b.createdAt?.toDate?.() || new Date(b.createdAt || 0);
        return db2 - da;
      });
      setUsers(usersData);
    } catch (error) { console.error("Error fetching users:", error); }
    setLoading(false);
  };

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  // Stats
  const stats = useMemo(() => {
    const s = { total: users.length, student: 0, faculty: 0, staff: 0, admin: 0 };
    users.forEach(u => { if (s[u.role] !== undefined) s[u.role]++; });
    return s;
  }, [users]);

  // Filtered + searched
  const displayUsers = useMemo(() => {
    let list = activeTab === 'all' ? users : users.filter(u => u.role === activeTab);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(u =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.department || '').toLowerCase().includes(q) ||
        (u.subRole || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [users, activeTab, search]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(displayUsers.length / rowsPerPage));
  const paginatedUsers = displayUsers.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  // Reset page on filters change
  useEffect(() => { setPage(1); }, [activeTab, search, rowsPerPage]);

  const handleSubRoleUpdate = async (userId, newSubRole) => {
    try {
      await updateDoc(doc(db, 'users', userId), { subRole: newSubRole || null });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, subRole: newSubRole || null } : u));
      showToast(`Sub-role ${newSubRole ? 'assigned' : 'removed'} successfully!`);
    } catch (error) { console.error("Error:", error); }
  };

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Are you sure you want to delete ${user.name || 'this user'}? This action cannot be undone.`)) return;
    try {
      await deleteDoc(doc(db, 'users', user.id));
      setUsers(prev => prev.filter(u => u.id !== user.id));
      showToast('User deleted successfully.');
    } catch (error) { console.error("Error:", error); }
  };

  const showDept = activeTab !== 'staff';
  const showRole = activeTab === 'all';

  if (loading) return <div className="p-8 text-slate-500 text-center">Loading users...</div>;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Toast */}
      {toast && (
        <div className="fixed top-6 right-6 z-[9999] bg-slate-900 text-white px-5 py-3 rounded-xl text-sm font-bold shadow-xl animate-in fade-in slide-in-from-top-4">
          ✅ {toast}
        </div>
      )}

      {/* Header */}
      <div className="pb-4 border-b border-card-border">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><FiShield className="text-primary" /> User Management</h1>
        <p className="text-slate-500 mt-1">Assign sub-roles, search users, and manage registered accounts.</p>
      </div>

      {/* PART 5 — Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Total Users', count: stats.total, icon: FiUsers, border: 'border-slate-200', bg: 'bg-slate-100', color: 'text-slate-700', activeRing: 'ring-slate-400/30', tab: 'all' },
          { label: 'Students', count: stats.student, icon: FiUserCheck, border: 'border-blue-200', bg: 'bg-blue-50', color: 'text-blue-600', activeRing: 'ring-blue-400/30', tab: 'student' },
          { label: 'Faculty', count: stats.faculty, icon: FiBriefcase, border: 'border-indigo-200', bg: 'bg-indigo-50', color: 'text-indigo-600', activeRing: 'ring-indigo-400/30', tab: 'faculty' },
          { label: 'Staff', count: stats.staff, icon: FiAperture, border: 'border-purple-200', bg: 'bg-purple-50', color: 'text-purple-600', activeRing: 'ring-purple-400/30', tab: 'staff' },
        ].map(c => (
          <div key={c.tab} onClick={() => setActiveTab(c.tab)}
            className={`card p-6 flex flex-row items-center justify-between cursor-pointer group transition-all duration-300 ${activeTab === c.tab ? `ring-2 ${c.activeRing} shadow-md scale-[1.02] bg-white` : 'hover:shadow-md hover:-translate-y-1 bg-slate-50/50'}`}>
            <div>
              <p className="text-slate-500 text-[11px] font-black uppercase tracking-widest mb-1.5">{c.label}</p>
              <h3 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">{c.count}</h3>
            </div>
            <div className={`w-14 h-14 rounded-2xl ${c.bg} flex items-center justify-center ${c.color} transition-transform duration-300 group-hover:scale-110 ${activeTab === c.tab ? 'scale-110 shadow-sm' : ''}`}>
              <c.icon size={26} />
            </div>
          </div>
        ))}
      </div>

      {/* PART 1 — Tabs */}
      <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl">
        {TABS.map(tab => {
          const count = tab.key === 'all' ? stats.total : (stats[tab.key] || 0);
          const active = activeTab === tab.key;
          return (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${
                active ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
              }`}>
              <tab.icon size={14} />
              {tab.label}
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${active ? 'bg-primary text-white' : 'bg-slate-200 text-slate-600'}`}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* PART 2 — Search */}
      <div className="relative">
        <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, email, department or sub-role..."
          className="w-full pl-11 pr-10 py-3 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-white"
        />
        {search && (
          <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors">
            <FiX size={16} />
          </button>
        )}
      </div>

      {/* PART 3 — Table */}
      <div className="card overflow-hidden border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3.5 font-bold w-10">#</th>
                <th className="px-4 py-3.5 font-bold">Name</th>
                <th className="px-4 py-3.5 font-bold">Email</th>
                {showRole && <th className="px-4 py-3.5 font-bold">Role</th>}
                {showDept && <th className="px-4 py-3.5 font-bold">Department</th>}
                <th className="px-4 py-3.5 font-bold">Sub-Role</th>
                <th className="px-4 py-3.5 font-bold">Phone</th>
                <th className="px-4 py-3.5 font-bold">Joined</th>
                <th className="px-4 py-3.5 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedUsers.length === 0 && (
                <tr>
                  <td colSpan="9" className="p-12 text-center text-slate-500">
                    {search ? (
                      <div><span className="text-2xl">🔍</span><p className="mt-2 font-bold">No users found matching "{search}"</p></div>
                    ) : (
                      <p className="italic">No users found.</p>
                    )}
                  </td>
                </tr>
              )}
              {paginatedUsers.map((user, idx) => {
                const subRoleOptions = getSubRoleOptions(user.role);
                const rowNum = (page - 1) * rowsPerPage + idx + 1;
                const badgeClass = SUBROLE_BADGE[user.role] || 'bg-slate-100 text-slate-600 border-slate-200';
                return (
                  <tr key={user.id} className={`hover:bg-blue-50/40 transition-colors ${idx % 2 === 1 ? 'bg-slate-50/50' : ''}`}>
                    <td className="px-4 py-3 text-slate-400 font-mono text-xs">{rowNum}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shrink-0">
                          {(user.name || 'U')[0].toUpperCase()}
                        </div>
                        <span className="font-bold text-slate-900">{user.name || 'Anonymous'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{user.email || '—'}</td>
                    {showRole && (
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border ${ROLE_BADGE[user.role] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                          {user.role || '—'}
                        </span>
                      </td>
                    )}
                    {showDept && (
                      <td className="px-4 py-3 text-slate-600 text-xs font-medium">{user.department || '—'}</td>
                    )}
                    <td className="px-4 py-3">
                      {user.subRole ? (
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${badgeClass}`}>
                          {formatSubRole(user.subRole)}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 text-xs">{user.phone || '—'}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs font-medium">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center gap-1.5 justify-end">
                        {subRoleOptions.length > 0 && (
                          <select
                            value={user.subRole || ''}
                            onChange={(e) => handleSubRoleUpdate(user.id, e.target.value)}
                            className="border border-slate-200 rounded-lg px-2 py-1.5 text-[11px] font-bold outline-none bg-white focus:ring-2 focus:ring-primary/30 cursor-pointer max-w-[130px]"
                            title="Assign Sub-Role"
                          >
                            <option value="">Assign role...</option>
                            {subRoleOptions.map(sr => (
                              <option key={sr} value={sr}>{formatSubRole(sr)}</option>
                            ))}
                          </select>
                        )}
                        {user.subRole && (
                          <button onClick={() => handleSubRoleUpdate(user.id, '')}
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors" title="Remove Sub-Role">
                            <FiUserMinus size={13} />
                          </button>
                        )}
                        <button onClick={() => handleDeleteUser(user)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete User">
                          <FiTrash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* PART 6 — Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50 flex-wrap gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-medium">Rows per page:</span>
            <select value={rowsPerPage} onChange={e => setRowsPerPage(Number(e.target.value))}
              className="border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold bg-white outline-none cursor-pointer">
              {[10, 25, 50].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            <span className="ml-2 text-slate-400">Showing {Math.min((page-1)*rowsPerPage+1, displayUsers.length)}–{Math.min(page*rowsPerPage, displayUsers.length)} of {displayUsers.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="p-1.5 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              <FiChevronLeft size={14} />
            </button>
            <span className="text-xs font-bold text-slate-600 px-2">Page {page} of {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="p-1.5 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              <FiChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
