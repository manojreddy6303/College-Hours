import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { clsx } from 'clsx';
import { 
  FiHome, FiUsers, FiBell, FiCalendar, FiMessageSquare, 
  FiAlertCircle, FiClock, FiCheckSquare, FiAward, FiTruck, 
  FiCoffee, FiBox, FiUser, FiLogOut, FiBriefcase, FiGrid, 
  FiStar, FiActivity, FiHeart, FiBookOpen
} from 'react-icons/fi';
import { FaRupeeSign } from 'react-icons/fa';

export default function Sidebar() {
  const { userData } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  if (!userData) return null;
  const { role, subRole, name } = userData;
  const initials = name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';

  const menuItems = [];

  // ——————————————————————————
  // ADMIN
  // ——————————————————————————
  if (role === 'admin') {
    menuItems.push({ name: 'User Management', path: '/admin/users', icon: FiUsers });
  }

  // ——————————————————————————
  // FACULTY — Default + Sub-Role Extras
  // ——————————————————————————
  if (role === 'faculty') {
    // Default faculty modules
    menuItems.push(
      { name: 'Home', path: '/faculty', icon: FiHome },
      { name: 'Announcements', path: '/faculty/announcements', icon: FiBell },
      { name: 'Deadlines', path: '/faculty/deadlines', icon: FiCalendar },
      { name: 'Q&A', path: '/faculty/qa', icon: FiMessageSquare },
      { name: 'Fees', path: '/faculty/fees', icon: FaRupeeSign }
    );
    // Sub-role additions
    if (subRole === 'hod') {
      menuItems.push(
        { name: 'Department', path: '/faculty/department', icon: FiGrid },
        { name: 'Timetable', path: '/faculty/timetable', icon: FiClock }
      );
    }
    if (subRole === 'class_advisor') {
      menuItems.push(
        { name: 'Leave Requests', path: '/faculty/leave-requests', icon: FiCalendar },
        { name: 'Complaints', path: '/faculty/complaints', icon: FiAlertCircle },
        { name: 'Timetable', path: '/faculty/timetable', icon: FiClock },
        { name: 'NSS', path: '/faculty/nss', icon: FiHeart }
      );
    }
    if (subRole === 'placement_officer') {
      menuItems.push(
        { name: 'Placements', path: '/faculty/placements', icon: FiBriefcase }
      );
    }
    if (subRole === 'research_faculty') {
      menuItems.push(
        { name: 'Research', path: '/faculty/research', icon: FiBookOpen }
      );
    }
  }

  // ——————————————————————————
  // STUDENT — Default + Sub-Role Extras
  // ——————————————————————————
  if (role === 'student') {
    // Default student modules
    menuItems.push(
      { name: 'Home', path: '/student', icon: FiHome },
      { name: 'Announcements', path: '/student/announcements', icon: FiBell },
      { name: 'Deadlines', path: '/student/deadlines', icon: FiCalendar },
      { name: 'Q&A', path: '/student/qa', icon: FiMessageSquare },
      { name: 'Fees', path: '/student/fees', icon: FaRupeeSign },
      { name: 'Complaints', path: '/student/complaints', icon: FiAlertCircle },
      { name: 'Timetable', path: '/student/timetable', icon: FiClock },
      { name: 'Attendance', path: '/student/attendance', icon: FiCheckSquare },
      { name: 'Results', path: '/student/results', icon: FiAward },
      { name: 'Transport', path: '/student/transport', icon: FiTruck },
      { name: 'Canteen', path: '/student/canteen', icon: FiCoffee },
      { name: 'Lost & Found', path: '/student/lost-found', icon: FiBox },
      { name: 'Placements', path: '/student/placements', icon: FiBriefcase }
    );
    // Sub-role additions
    if (subRole === 'student_council' || subRole === 'cultural_head') {
      menuItems.push({ name: 'Student Events', path: '/student/events', icon: FiStar });
    }
    if (subRole === 'sports_captain') {
      menuItems.push({ name: 'Sports', path: '/student/sports', icon: FiActivity });
    }
    if (subRole === 'nss_volunteer') {
      menuItems.push({ name: 'NSS', path: '/student/nss', icon: FiHeart });
    }
    if (subRole === 'class_representative') {
      menuItems.push({ name: 'Student Events', path: '/student/events', icon: FiStar });
    }
    // Always show profile last
    menuItems.push({ name: 'Profile', path: '/student/profile', icon: FiUser });
  }

  // ——————————————————————————
  // STAFF — Sub-Role Specific
  // ——————————————————————————
  if (role === 'staff') {
    menuItems.push({ name: 'Home', path: '/staff', icon: FiHome });
    if (subRole === 'fee_staff') menuItems.push({ name: 'Fees', path: '/staff/fees', icon: FaRupeeSign });
    if (subRole === 'transportation_staff') menuItems.push({ name: 'Transport', path: '/staff/transport', icon: FiTruck });
    if (subRole === 'canteen_staff') menuItems.push({ name: 'Canteen', path: '/staff/canteen', icon: FiCoffee });
    if (subRole === 'attendance_staff') menuItems.push({ name: 'Attendance', path: '/staff/attendance', icon: FiCheckSquare });
    if (subRole === 'exam_staff') menuItems.push({ name: 'Results', path: '/staff/exams', icon: FiAward });
    menuItems.push({ name: 'Profile', path: '/staff/profile', icon: FiUser });
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="w-[240px] bg-[#f0f7ff] border-r border-[#e0efff] flex-col h-full z-10 shrink-0 hidden md:flex">
        <div className="p-6 overflow-hidden">
          <h1 className="text-2xl font-black text-primary tracking-tight truncate flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">CH</div>
            CollegeHours
          </h1>
        </div>
        
        {/* Sub-role badge */}
        {subRole && (
          <div className="mx-4 mb-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-[10px] font-black uppercase tracking-widest text-amber-600">{subRole.replace(/_/g, ' ')}</p>
          </div>
        )}

        <div className="flex-1 overflow-y-auto py-2 px-4 flex flex-col gap-1.5 custom-scrollbar">
          {menuItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.name === 'Home'}
              className={({ isActive }) =>
                clsx(
                  "flex items-center gap-3 px-4 py-3 rounded-full text-sm font-bold transition-all duration-200",
                  isActive 
                    ? "bg-primary text-white shadow-md shadow-blue-500/20" 
                    : "text-slate-600 hover:bg-blue-100/50 hover:text-slate-900"
                )
              }
            >
              <item.icon className="text-lg shrink-0" />
              <span className="truncate">{item.name}</span>
            </NavLink>
          ))}
        </div>

        <div className="p-5 border-t border-[#e0efff] bg-white/50 backdrop-blur-sm">
          <NavLink to={`/${role}/profile`} className="flex items-center gap-3 mb-4 overflow-hidden group hover:bg-white rounded-xl p-2 transition-colors cursor-pointer">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold shrink-0 border border-blue-200 group-hover:shadow-sm transition-all">
              {initials}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-slate-900 truncate">{name}</p>
              <p className="text-xs font-semibold text-slate-500 capitalize truncate">
                {role} {subRole ? `• ${subRole.replace(/_/g, ' ')}` : ''}
              </p>
            </div>
          </NavLink>
          <button 
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 shadow-sm hover:shadow hover:text-red-600 hover:border-red-200 rounded-xl transition-all"
          >
            <FiLogOut /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full bg-white border-t border-slate-200 flex items-center overflow-x-auto px-2 py-2 z-50 shadow-[0_-4px_20px_-10px_rgba(0,0,0,0.1)] no-scrollbar gap-1">
        {menuItems.slice(0, 8).map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            end={item.name === 'Home'}
            className={({ isActive }) =>
              clsx(
                "flex flex-col items-center justify-center min-w-[64px] px-2 py-2 rounded-xl text-[10px] font-bold transition-all duration-200 gap-1",
                isActive 
                  ? "text-primary bg-blue-50" 
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
              )
            }
          >
            <item.icon size={20} className="shrink-0 transition-transform" />
            <span className="truncate w-full text-center">{item.name}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
