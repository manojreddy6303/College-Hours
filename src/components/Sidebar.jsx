import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useAlerts } from '../contexts/AlertContext';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { clsx } from 'clsx';
import { 
  FiHome, FiUsers, FiBell, FiCalendar, FiMessageSquare, 
  FiAlertCircle, FiClock, FiCheckSquare, FiAward, FiTruck, 
  FiCoffee, FiBox, FiUser, FiLogOut, FiBriefcase, FiGrid, 
  FiStar, FiActivity, FiHeart, FiBookOpen, FiMap
} from 'react-icons/fi';
import { FaRupeeSign } from 'react-icons/fa';

import AnimatedLogo from './AnimatedLogo';

export default function Sidebar() {
  const { userData } = useAuth();
  const { unreadCount } = useAlerts();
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
    menuItems.push(
      { name: 'User Management', path: '/admin/users', icon: FiUsers },
      { name: 'Transport Management', path: '/admin/transport', icon: FiMap }
    );
  }

  // ——————————————————————————
  // FACULTY — Default + Sub-Role Extras
  // ——————————————————————————
  if (role === 'faculty') {
    menuItems.push(
      { name: 'Home', path: '/faculty', icon: FiHome },
      { name: 'Announcements', path: '/faculty/announcements', icon: FiBell },
      { name: 'Deadlines', path: '/faculty/deadlines', icon: FiCalendar },
      { name: 'Doubt Desk', path: '/faculty/qa', icon: FiMessageSquare },
      { name: 'Appointments', path: '/faculty/appointments', icon: FiCalendar },
      { name: 'Fees', path: '/faculty/fees', icon: FaRupeeSign }
    );
    if (subRole === 'hod') {
      menuItems.push(
        { name: 'Department', path: '/faculty/department', icon: FiGrid },
        { name: 'Timetable', path: '/faculty/timetable', icon: FiClock }
      );
    }
    if (subRole === 'dept_attendance_incharge') {
      menuItems.push(
        { name: 'Leave Requests', path: '/faculty/leave-requests', icon: FiCalendar },
        { name: 'Complaints', path: '/faculty/complaints', icon: FiAlertCircle },
        { name: 'Timetable', path: '/faculty/timetable', icon: FiClock },
        { name: 'NSS', path: '/faculty/nss', icon: FiHeart }
      );
    }
    if (subRole === 'placement_officer') {
      menuItems.push({ name: 'Placements', path: '/faculty/placements', icon: FiBriefcase });
    }
    if (subRole === 'research_faculty') {
      menuItems.push({ name: 'Research', path: '/faculty/research', icon: FiBookOpen });
    }
  }

  // ——————————————————————————
  // STUDENT — Default + Sub-Role Extras
  // ——————————————————————————
  if (role === 'student') {
    menuItems.push(
      { name: 'Home', path: '/student', icon: FiHome },
      { name: 'Announcements', path: '/student/announcements', icon: FiBell },
      { name: 'Deadlines', path: '/student/deadlines', icon: FiCalendar },
      { name: 'Doubt Desk', path: '/student/qa', icon: FiMessageSquare },
      { name: 'Appointments', path: '/student/appointments', icon: FiCalendar },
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
    if (subRole === 'placement_staff') menuItems.push({ name: 'Placements', path: '/staff/placements', icon: FiBriefcase });
    if (subRole === 'driver_staff' || subRole === 'bus_incharge_staff') menuItems.push({ name: 'My Route', path: '/staff/my-route', icon: FiTruck });
    menuItems.push({ name: 'Profile', path: '/staff/profile', icon: FiUser });
  }

  return (
    <>
      {/* Desktop Sidebar (Premium Light Theme) */}
      <aside className="w-[260px] bg-white border-r border-slate-200/60 flex-col h-full z-10 shrink-0 hidden md:flex shadow-[4px_0_24px_-12px_rgba(0,0,0,0.02)]">
        <div className="p-6 overflow-hidden">
          <h1 className="text-[22px] font-black tracking-tight flex items-center gap-2 truncate">
            <AnimatedLogo className="w-8 h-8 shrink-0" playOnSidebarToggle={false} />
            <span style={{ fontFamily: "'Lobster', cursive" }} className="tracking-wide font-normal pt-1 drop-shadow-sm">
              <span className="text-[#E62C27]">College</span>
              <span className="text-[#1685C8]">Hours</span>
            </span>
          </h1>
        </div>
        
        {/* Sub-role badge */}
        {subRole && (
          <div className="mx-6 mb-4 px-3 py-1.5 bg-slate-50 border border-slate-200/60 rounded-lg flex items-center justify-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 truncate">{subRole.replace(/_/g, ' ')}</p>
          </div>
        )}

        <div className="flex-1 overflow-y-auto py-2 px-5 flex flex-col gap-1 custom-scrollbar">
          {menuItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.name === 'Home'}
              className={({ isActive }) =>
                clsx(
                  "flex items-center gap-3.5 px-4 py-3 rounded-xl text-[13px] font-semibold transition-all duration-200 select-none",
                  isActive 
                    ? "bg-indigo-50/80 text-primary shadow-sm ring-1 ring-primary/10" 
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                )
              }
            >
              <item.icon className={({ isActive }) => clsx("text-[18px] shrink-0 transition-transform duration-300", isActive && "scale-110")} />
              <div className="flex-1 flex items-center justify-between min-w-0">
                <span className="truncate">{item.name}</span>
                {item.name === 'Home' && role === 'student' && unreadCount > 0 && (
                  <span className="shrink-0 ml-2 bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-[20px] text-center shadow-[0_2px_8px_-2px_rgba(239,68,68,0.6)]">
                    {unreadCount}
                  </span>
                )}
              </div>
            </NavLink>
          ))}
        </div>

        {/* User Profile Section */}
        <div className="p-5 border-t border-slate-200/60 bg-slate-50/50 mt-auto">
          <div className="flex items-center gap-3 mb-4 p-2 rounded-xl transition-colors">
            <div className="w-10 h-10 rounded-full bg-indigo-100 text-primary flex items-center justify-center font-bold shrink-0 border border-indigo-200/50 shadow-sm">
              {initials}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-slate-900 truncate">{name}</p>
              <p className="text-xs font-medium text-slate-500 capitalize truncate">
                {role}
              </p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 text-[13px] font-bold text-slate-600 bg-white border border-slate-200/80 shadow-sm hover:shadow-md hover:text-red-600 hover:border-red-200 rounded-xl transition-all select-none"
          >
            <FiLogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Tab Bar (Glassmorphic) */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full bg-white/80 backdrop-blur-xl border-t border-slate-200/80 flex items-center overflow-x-auto px-2 py-2 z-50 shadow-[0_-8px_30px_-15px_rgba(0,0,0,0.1)] custom-scrollbar gap-1 pointer-events-auto">
        <div className="flex gap-1 min-w-max mx-auto px-2">
          {menuItems.slice(0, 6).map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.name === 'Home'}
              className={({ isActive }) =>
                clsx(
                  "flex flex-col items-center justify-center min-w-[70px] px-2 py-2.5 rounded-2xl text-[10px] font-bold transition-all duration-300 gap-1.5",
                  isActive 
                    ? "text-primary bg-indigo-50/80 shadow-sm ring-1 ring-primary/10" 
                    : "text-slate-500 hover:text-slate-900 active:scale-95"
                )
              }
            >
              <div className="relative">
                <item.icon size={20} className={clsx("shrink-0 transition-transform duration-300", ({ isActive }) => isActive && "scale-110")} />
                {item.name === 'Home' && role === 'student' && unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[8px] font-black px-1 py-0.5 rounded-full min-w-[14px] text-center shadow-md">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>
              <span className="truncate w-full text-center">{item.name}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </>
  );
}
