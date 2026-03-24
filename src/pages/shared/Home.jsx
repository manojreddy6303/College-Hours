import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { Link } from 'react-router-dom';
import { 
  FiPlusCircle, FiMessageCircle, FiAlertCircle, FiFileText,
  FiUsers, FiUserCheck, FiBriefcase, FiAperture, FiBell,
  FiCalendar, FiCheckSquare, FiCoffee, FiTruck, FiAward
} from 'react-icons/fi';
import { FaRupeeSign } from 'react-icons/fa';
import SmartAlerts from '../../components/SmartAlerts';

// Safe query helper
const safeCount = async (q) => {
  try {
    const snapshot = await getDocs(q);
    return snapshot.size;
  } catch (e) {
    console.warn("Dashboard query failed (non-fatal):", e.message);
    return 0;
  }
};

export default function Home() {
  const { userData } = useAuth();
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  });

  useEffect(() => {
    if (!userData) return;

    const fetchStats = async () => {
      setLoading(true);
      const newStats = {};

      try {
        if (userData.role === 'admin') {
          const [totalUsers, totalStudents, totalStaff, totalFaculty] = await Promise.all([
            safeCount(collection(db, 'users')),
            safeCount(query(collection(db, 'users'), where('role', '==', 'student'))),
            safeCount(query(collection(db, 'users'), where('role', '==', 'staff'))),
            safeCount(query(collection(db, 'users'), where('role', '==', 'faculty')))
          ]);
          Object.assign(newStats, { totalUsers, totalStudents, totalStaff, totalFaculty });
        }
        else if (userData.role === 'faculty') {
          const [totalAnnouncements, unansweredQuestions, upcomingDeadlines] = await Promise.all([
            safeCount(query(collection(db, 'announcements'), where('postedByUid', '==', userData.uid))),
            safeCount(query(collection(db, 'questions'), where('isAnswered', '==', false))),
            safeCount(collection(db, 'deadlines'))
          ]);
          Object.assign(newStats, { totalAnnouncements, unansweredQuestions, upcomingDeadlines });
        }
        else if (userData.role === 'student') {
          const [pendingFees, pendingComplaints, upcomingDeadlines] = await Promise.all([
            safeCount(query(collection(db, 'fees'), where('studentUid', '==', userData.uid))),
            safeCount(query(collection(db, 'complaints'), where('raisedByUid', '==', userData.uid))),
            safeCount(collection(db, 'deadlines'))
          ]);
          Object.assign(newStats, { pendingFees, pendingComplaints, upcomingDeadlines, attendancePercentage: '75%' });
        }
        else if (userData.role === 'staff') {
          if (userData.subRole === 'fee_staff') {
            newStats.pendingFees = await safeCount(query(collection(db, 'fees'), where('status', '==', 'unpaid')));
          }
          if (userData.subRole === 'canteen_staff') {
            newStats.menuItems = await safeCount(collection(db, 'canteenMenu'));
          }
          if (userData.subRole === 'transportation_staff') {
            newStats.routes = await safeCount(collection(db, 'busRoutes'));
          }
          if (userData.subRole === 'attendance_staff') {
            newStats.records = await safeCount(collection(db, 'attendance'));
          }
          if (userData.subRole === 'exam_staff') {
            newStats.results = await safeCount(collection(db, 'results'));
          }
        }
      } catch (error) {
        console.error("Error fetching stats:", error);
      }

      setStats(newStats);
      setLoading(false);
    };

    fetchStats();
  }, [userData]);

  if (!userData) return null;

  const firstName = userData.name?.split(' ')[0] || 'User';

  return (
    <div className="space-y-8 max-w-[1400px] mx-auto">
      {/* Header Greeting */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">
            {getGreeting()}, <span className="text-primary">{firstName}</span>
          </h1>
          <p className="text-slate-500 mt-2 font-medium">{currentDate}</p>
        </div>
        {userData.role === 'student' && userData.department && (
          <div className="px-4 py-2 bg-indigo-50 border border-indigo-100 rounded-xl">
            <p className="text-sm font-bold text-indigo-700">{userData.department}</p>
          </div>
        )}
      </div>

      {userData.role === 'student' && <SmartAlerts />}

      {/* Stat Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 animate-pulse">
          {[1,2,3,4].map(i => <div key={i} className="h-32 bg-slate-200 rounded-2xl w-full"></div>)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Admin Stats */}
          {userData.role === 'admin' && (
            <>
              <StatCard title="Total Users" value={stats.totalUsers} icon={FiUsers} color="text-slate-700" bg="bg-slate-100" />
              <StatCard title="Total Students" value={stats.totalStudents} icon={FiUserCheck} color="text-blue-700" bg="bg-blue-50" />
              <StatCard title="Total Faculty" value={stats.totalFaculty} icon={FiBriefcase} color="text-indigo-700" bg="bg-indigo-50" />
              <StatCard title="Total Staff" value={stats.totalStaff} icon={FiAperture} color="text-purple-700" bg="bg-purple-50" />
            </>
          )}

          {/* Faculty Stats */}
          {userData.role === 'faculty' && (
            <>
              <StatCard title="My Announcements" value={stats.totalAnnouncements} icon={FiBell} color="text-blue-700" bg="bg-blue-50" />
              <StatCard title="Unanswered Doubts" value={stats.unansweredQuestions} icon={FiMessageCircle} color="text-rose-700" bg="bg-rose-50" />
              <StatCard title="Upcoming Deadlines" value={stats.upcomingDeadlines} icon={FiCalendar} color="text-amber-700" bg="bg-amber-50" />
            </>
          )}

          {/* Student Stats */}
          {userData.role === 'student' && (
            <>
              <StatCard title="Pending Fees" value={stats.pendingFees} icon={FaRupeeSign} color="text-rose-700" bg="bg-rose-50" />
              <StatCard title="Pending Complaints" value={stats.pendingComplaints} icon={FiAlertCircle} color="text-amber-700" bg="bg-amber-50" />
              <StatCard title="Upcoming Deadlines" value={stats.upcomingDeadlines} icon={FiCalendar} color="text-blue-700" bg="bg-blue-50" />
              <StatCard title="Attendance" value={stats.attendancePercentage} icon={FiCheckSquare} color="text-emerald-700" bg="bg-emerald-50" />
            </>
          )}

          {/* Staff Stats */}
          {userData.role === 'staff' && stats.pendingFees !== undefined && (
             <StatCard title="Pending Unpaid Fees" value={stats.pendingFees} icon={FaRupeeSign} color="text-rose-700" bg="bg-rose-50" />
          )}
          {userData.role === 'staff' && stats.menuItems !== undefined && (
             <StatCard title="Menu Items" value={stats.menuItems} icon={FiCoffee} color="text-emerald-700" bg="bg-emerald-50" />
          )}
          {userData.role === 'staff' && stats.routes !== undefined && (
             <StatCard title="Bus Routes" value={stats.routes} icon={FiTruck} color="text-blue-700" bg="bg-blue-50" />
          )}
          {userData.role === 'staff' && stats.records !== undefined && (
             <StatCard title="Attendance Records" value={stats.records} icon={FiCheckSquare} color="text-indigo-700" bg="bg-indigo-50" />
          )}
          {userData.role === 'staff' && stats.results !== undefined && (
             <StatCard title="Exam Results" value={stats.results} icon={FiAward} color="text-amber-700" bg="bg-amber-50" />
          )}
        </div>
      )}

      {/* Quick Actions & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-5">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Recent Activity Flow</h2>
          <div className="card p-8 min-h-[300px] flex items-center justify-center bg-slate-50/50 border-dashed border-2 border-slate-200 shadow-none">
            <div className="text-center">
              <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center mx-auto mb-4 text-slate-400 border border-slate-100">
                <FiAlertCircle size={28} />
              </div>
              <h3 className="text-slate-700 font-bold">No Recent Activity</h3>
              <p className="text-sm text-slate-500 mt-1">Updates and notifications will appear here.</p>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Quick Actions</h2>
          <div className="card p-5 space-y-3 flex flex-col glass-card border-none bg-white/70">
            {userData.role === 'faculty' && (
              <>
                <QuickActionLink to="/faculty/announcements" icon={<FiPlusCircle />} text="Post Announcement" color="bg-blue-50 text-blue-700 hover:bg-blue-100 ring-blue-500" />
                <QuickActionLink to="/faculty/deadlines" icon={<FiFileText />} text="Add Deadline" color="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 ring-indigo-500" />
              </>
            )}

            {userData.role === 'student' && (
              <>
                <QuickActionLink to="/student/complaints" icon={<FiAlertCircle />} text="Raise Complaint" color="bg-amber-50 text-amber-700 hover:bg-amber-100 ring-amber-500" />
                <QuickActionLink to="/student/qa" icon={<FiMessageCircle />} text="Ask Doubt" color="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 ring-emerald-500" />
              </>
            )}

            {userData.role === 'staff' && userData.subRole === 'fee_staff' && (
              <QuickActionLink to="/staff/fees" icon={<FiFileText />} text="Manage Fees" color="bg-blue-50 text-blue-700 hover:bg-blue-100 ring-blue-500" />
            )}

            {userData.role === 'admin' && (
              <QuickActionLink to="/admin/users" icon={<FiUsers />} text="Manage Users" color="bg-primary text-white hover:bg-primary-hover shadow-md shadow-primary/20 ring-primary" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const StatCard = ({ title, value, icon: Icon, color, bg }) => {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = typeof value === 'string' ? parseInt(value) || 0 : (value || 0);
    if (end === 0) {
      setDisplayValue(0);
      return;
    }
    const duration = 1200;
    const increment = end / (duration / 16);
    const timer = setInterval(() => {
      start += increment;
      if(start >= end) {
        setDisplayValue(end);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.ceil(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [value]);

  const formatting = typeof value === 'string' && value.includes('%') ? '%' : '';

  return (
    <div className="card p-6 flex items-center justify-between group cursor-default">
      <div>
        <h3 className="text-slate-500 text-[11px] font-black uppercase tracking-widest mb-1.5">{title}</h3>
        <p className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">
          {displayValue}{formatting}
        </p>
      </div>
      {Icon && (
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 ${bg} ${color}`}>
          <Icon size={24} />
        </div>
      )}
    </div>
  );
};

const QuickActionLink = ({ to, icon, text, color }) => (
  <Link to={to} className={`flex items-center gap-3.5 px-4 py-3.5 rounded-xl font-bold transition-all focus:ring-2 ${color} hover:shadow-sm`}>
    <span className="text-xl">{icon}</span>
    {text}
  </Link>
);

