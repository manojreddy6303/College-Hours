import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AlertProvider } from './contexts/AlertContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';

// Auth Pages
import Login from './pages/Login';
import Signup from './pages/Signup';

// Admin Pages
import UserManagement from './pages/admin/UserManagement';
import TransportManagement from './pages/admin/TransportManagement';

// Shared Pages
import Home from './pages/shared/Home';
import Announcements from './pages/shared/Announcements';
import Deadlines from './pages/shared/Deadlines';
import QA from './pages/shared/QA';
import Fees from './pages/shared/Fees';
import Complaints from './pages/shared/Complaints';
import Timetable from './pages/shared/Timetable';
import Attendance from './pages/shared/Attendance';
import Results from './pages/shared/Results';
import Transport from './pages/shared/Transport';
import Canteen from './pages/shared/Canteen';
import LostFound from './pages/shared/LostFound';
import Profile from './pages/shared/Profile';

// New Sub-Role Modules
import Placements from './pages/shared/Placements';
import DepartmentOverview from './pages/shared/DepartmentOverview';
import StudentEvents from './pages/shared/StudentEvents';
import Sports from './pages/shared/Sports';
import NSS from './pages/shared/NSS';
import Research from './pages/shared/Research';
import LeaveRequests from './pages/shared/LeaveRequests';
import MyRoute from './pages/shared/MyRoute';
import Appointments from './pages/shared/Appointments';

// A simple component to redirect users to their role-specific dashboard
const HomeRedirect = () => {
  const { userData, loading } = useAuth();
  if (loading) return null;
  if (!userData) return <Navigate to="/login" replace />;
  if (userData.role === 'admin') return <Navigate to="/admin/users" replace />;
  if (userData.role === 'faculty') return <Navigate to="/faculty" replace />;
  if (userData.role === 'student') return <Navigate to="/student" replace />;
  if (userData.role === 'staff') return <Navigate to="/staff" replace />;
  return <Navigate to="/login" replace />;
};

export default function App() {
  return (
    <AuthProvider>
      <AlertProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<HomeRedirect />} />
            
            {/* Admin Routes */}
            <Route path="admin/users" element={<ProtectedRoute allowedRoles={['admin']}><UserManagement /></ProtectedRoute>} />
            <Route path="admin/transport" element={<ProtectedRoute allowedRoles={['admin']}><TransportManagement /></ProtectedRoute>} />
            <Route path="admin/profile" element={<ProtectedRoute allowedRoles={['admin']}><Profile /></ProtectedRoute>} />
            
            {/* Faculty Routes - Default */}
            <Route path="faculty" element={<ProtectedRoute allowedRoles={['faculty']}><Home /></ProtectedRoute>} />
            <Route path="faculty/announcements" element={<ProtectedRoute allowedRoles={['faculty']}><Announcements /></ProtectedRoute>} />
            <Route path="faculty/deadlines" element={<ProtectedRoute allowedRoles={['faculty']}><Deadlines /></ProtectedRoute>} />
            <Route path="faculty/qa" element={<ProtectedRoute allowedRoles={['faculty']}><QA /></ProtectedRoute>} />
            <Route path="faculty/fees" element={<ProtectedRoute allowedRoles={['faculty']}><Fees /></ProtectedRoute>} />
            <Route path="faculty/appointments" element={<ProtectedRoute allowedRoles={['faculty']}><Appointments /></ProtectedRoute>} />
            <Route path="faculty/profile" element={<ProtectedRoute allowedRoles={['faculty']}><Profile /></ProtectedRoute>} />

            {/* Faculty Sub-Role Routes */}
            <Route path="faculty/placements" element={<ProtectedRoute allowedRoles={['faculty']}><Placements /></ProtectedRoute>} />
            <Route path="faculty/department" element={<ProtectedRoute allowedRoles={['faculty']}><DepartmentOverview /></ProtectedRoute>} />
            <Route path="faculty/complaints" element={<ProtectedRoute allowedRoles={['faculty']}><Complaints /></ProtectedRoute>} />
            <Route path="faculty/timetable" element={<ProtectedRoute allowedRoles={['faculty']}><Timetable /></ProtectedRoute>} />
            <Route path="faculty/nss" element={<ProtectedRoute allowedRoles={['faculty']}><NSS /></ProtectedRoute>} />
            <Route path="faculty/research" element={<ProtectedRoute allowedRoles={['faculty']}><Research /></ProtectedRoute>} />
            <Route path="faculty/leave-requests" element={<ProtectedRoute allowedRoles={['faculty']}><LeaveRequests /></ProtectedRoute>} />

            {/* Student Routes - Default */}
            <Route path="student" element={<ProtectedRoute allowedRoles={['student']}><Home /></ProtectedRoute>} />
            <Route path="student/announcements" element={<ProtectedRoute allowedRoles={['student']}><Announcements /></ProtectedRoute>} />
            <Route path="student/deadlines" element={<ProtectedRoute allowedRoles={['student']}><Deadlines /></ProtectedRoute>} />
            <Route path="student/qa" element={<ProtectedRoute allowedRoles={['student']}><QA /></ProtectedRoute>} />
            <Route path="student/fees" element={<ProtectedRoute allowedRoles={['student']}><Fees /></ProtectedRoute>} />
            <Route path="student/complaints" element={<ProtectedRoute allowedRoles={['student']}><Complaints /></ProtectedRoute>} />
            <Route path="student/timetable" element={<ProtectedRoute allowedRoles={['student']}><Timetable /></ProtectedRoute>} />
            <Route path="student/attendance" element={<ProtectedRoute allowedRoles={['student']}><Attendance /></ProtectedRoute>} />
            <Route path="student/results" element={<ProtectedRoute allowedRoles={['student']}><Results /></ProtectedRoute>} />
            <Route path="student/transport" element={<ProtectedRoute allowedRoles={['student']}><Transport /></ProtectedRoute>} />
            <Route path="student/canteen" element={<ProtectedRoute allowedRoles={['student']}><Canteen /></ProtectedRoute>} />
            <Route path="student/lost-found" element={<ProtectedRoute allowedRoles={['student']}><LostFound /></ProtectedRoute>} />
            <Route path="student/profile" element={<ProtectedRoute allowedRoles={['student']}><Profile /></ProtectedRoute>} />
            <Route path="student/appointments" element={<ProtectedRoute allowedRoles={['student']}><Appointments /></ProtectedRoute>} />
            <Route path="student/placements" element={<ProtectedRoute allowedRoles={['student']}><Placements /></ProtectedRoute>} />

            {/* Student Sub-Role Routes */}
            <Route path="student/events" element={<ProtectedRoute allowedRoles={['student']}><StudentEvents /></ProtectedRoute>} />
            <Route path="student/sports" element={<ProtectedRoute allowedRoles={['student']}><Sports /></ProtectedRoute>} />
            <Route path="student/nss" element={<ProtectedRoute allowedRoles={['student']}><NSS /></ProtectedRoute>} />

            {/* Staff Routes */}
            <Route path="staff" element={<ProtectedRoute allowedRoles={['staff']}><Home /></ProtectedRoute>} />
            <Route path="staff/placements" element={<ProtectedRoute allowedRoles={['staff']}><Placements /></ProtectedRoute>} />
            <Route path="staff/my-route" element={<ProtectedRoute allowedRoles={['staff']}><MyRoute /></ProtectedRoute>} />
            <Route path="staff/profile" element={<ProtectedRoute allowedRoles={['staff']}><Profile /></ProtectedRoute>} />
          </Route>
        </Routes>
      </BrowserRouter>
      </AlertProvider>
    </AuthProvider>
  );
}
