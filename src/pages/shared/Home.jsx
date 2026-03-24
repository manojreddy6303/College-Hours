import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { Link } from 'react-router-dom';
import { FiPlusCircle, FiMessageCircle, FiAlertCircle, FiFileText } from 'react-icons/fi';

// Safe query helper — each query is isolated so one failure doesn't crash the dashboard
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
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Header Greeting */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          {getGreeting()}, {firstName}
        </h1>
        <p className="text-slate-500 mt-1">{currentDate}</p>
        {userData.role === 'student' && userData.department && (
          <p className="text-sm font-semibold text-primary mt-1">{userData.department}</p>
        )}
      </div>

      {/* Stat Cards */}
      {loading ? (
        <div className="text-slate-500 animate-pulse">Loading dashboard...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

          {/* Admin Stats */}
          {userData.role === 'admin' && (
            <>
              <StatCard title="Total Users" value={stats.totalUsers} color="border-t-blue-500" />
              <StatCard title="Total Students" value={stats.totalStudents} color="border-t-emerald-500" />
              <StatCard title="Total Faculty" value={stats.totalFaculty} color="border-t-indigo-500" />
              <StatCard title="Total Staff" value={stats.totalStaff} color="border-t-purple-500" />
            </>
          )}

          {/* Faculty Stats */}
          {userData.role === 'faculty' && (
            <>
              <StatCard title="My Announcements" value={stats.totalAnnouncements} color="border-t-blue-500" />
              <StatCard title="Unanswered Q&A" value={stats.unansweredQuestions} color="border-t-red-500" />
              <StatCard title="Upcoming Deadlines" value={stats.upcomingDeadlines} color="border-t-amber-500" />
            </>
          )}

          {/* Student Stats */}
          {userData.role === 'student' && (
            <>
              <StatCard title="Pending Fees" value={stats.pendingFees} color="border-t-red-500" />
              <StatCard title="Pending Complaints" value={stats.pendingComplaints} color="border-t-amber-500" />
              <StatCard title="Upcoming Deadlines" value={stats.upcomingDeadlines} color="border-t-blue-500" />
              <StatCard title="Attendance" value={stats.attendancePercentage} color="border-t-emerald-500" />
            </>
          )}

          {/* Staff Stats */}
          {userData.role === 'staff' && stats.pendingFees !== undefined && (
             <StatCard title="Pending Unpaid Fees" value={stats.pendingFees} color="border-t-red-500" />
          )}
          {userData.role === 'staff' && stats.menuItems !== undefined && (
             <StatCard title="Menu Items" value={stats.menuItems} color="border-t-emerald-500" />
          )}
          {userData.role === 'staff' && stats.routes !== undefined && (
             <StatCard title="Bus Routes" value={stats.routes} color="border-t-blue-500" />
          )}
          {userData.role === 'staff' && stats.records !== undefined && (
             <StatCard title="Attendance Records" value={stats.records} color="border-t-indigo-500" />
          )}
          {userData.role === 'staff' && stats.results !== undefined && (
             <StatCard title="Exam Results" value={stats.results} color="border-t-amber-500" />
          )}
        </div>
      )}

      {/* Quick Actions & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-bold text-slate-800">Recent Activity Flow</h2>
          <div className="card p-6 min-h-[300px] flex items-center justify-center text-slate-500">
            No recent activity to show yet.
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-800">Quick Actions</h2>
          <div className="card p-4 space-y-2 flex flex-col">

            {userData.role === 'faculty' && (
              <>
                <QuickActionLink to="/faculty/announcements" icon={<FiPlusCircle />} text="Post Announcement" color="bg-blue-50 text-blue-700 hover:bg-blue-100" />
                <QuickActionLink to="/faculty/deadlines" icon={<FiFileText />} text="Add Deadline" color="bg-indigo-50 text-indigo-700 hover:bg-indigo-100" />
              </>
            )}

            {userData.role === 'student' && (
              <>
                <QuickActionLink to="/student/complaints" icon={<FiAlertCircle />} text="Raise Complaint" color="bg-amber-50 text-amber-700 hover:bg-amber-100" />
                <QuickActionLink to="/student/qa" icon={<FiMessageCircle />} text="Ask Question" color="bg-emerald-50 text-emerald-700 hover:bg-emerald-100" />
              </>
            )}

            {userData.role === 'staff' && userData.subRole === 'fee_staff' && (
              <QuickActionLink to="/staff/fees" icon={<FiFileText />} text="Manage Fees" color="bg-blue-50 text-blue-700 hover:bg-blue-100" />
            )}

            {userData.role === 'admin' && (
              <QuickActionLink to="/admin/users" icon={<FiPlusCircle />} text="Manage Users" color="bg-primary text-white hover:bg-blue-700" />
            )}

          </div>
        </div>
      </div>
    </div>
  );
}

const StatCard = ({ title, value, color }) => {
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
    <div className={`card p-6 border-t-4 ${color} animate-in zoom-in-95`}>
      <h3 className="text-slate-500 text-sm font-medium">{title}</h3>
      <p className="text-3xl font-black text-slate-800 tracking-tight mt-2">
        {displayValue}{formatting}
      </p>
    </div>
  );
};

const QuickActionLink = ({ to, icon, text, color }) => (
  <Link to={to} className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${color}`}>
    <span className="text-lg">{icon}</span>
    {text}
  </Link>
);
