import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';
import AnimatedLogo from '../components/AnimatedLogo';

export default function Login() {
  const [loginType, setLoginType] = useState('student'); // student, faculty, staff, admin
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const userCred = await signInWithEmailAndPassword(auth, email, password);
      const userDoc = await getDoc(doc(db, 'users', userCred.user.uid));
      
      if (userDoc.exists()) {
        const userRole = userDoc.data().role;
        
        // Verify role matches selected portal
        if (userRole !== loginType) {
          setError(`This account is registered as ${userRole}. Please use the correct ${userRole} portal.`);
          setLoading(false);
          return;
        }

        if (userRole === 'admin') navigate('/admin/users');
        else if (userRole === 'faculty') navigate('/faculty');
        else if (userRole === 'student') navigate('/student');
        else if (userRole === 'staff') navigate('/staff');
        else navigate('/');
      } else {
        setError('User record not found. Please contact admin.');
      }
    } catch (err) {
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-login-credentials') {
        setError('Incorrect password or email.');
      } else {
        setError('Failed to login: ' + err.message);
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-page-bg">
      <div className="card w-full max-w-md p-8 shadow-lg border border-slate-100">
        <div className="text-center mb-8 flex flex-col items-center">
          <AnimatedLogo className="w-16 h-16 mb-4" />
          <h1 className="text-4xl mb-2 flex justify-center w-full" style={{ fontFamily: "'Lobster', cursive" }}>
            <span className="text-[#E62C27]">College</span>
            <span className="text-[#1685C8]">Hours</span>
          </h1>
          <p className="text-slate-500 font-medium italic text-sm">Forged in Assignments and Attendance</p>
        </div>

        {/* Portal Tabs */}
        <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
          {['student', 'faculty', 'staff'].map((type) => (
            <button
              key={type}
              onClick={() => { setLoginType(type); setError(''); }}
              className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
                loginType === type ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
        
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-xs font-bold mb-6 border border-red-100 animate-in fade-in slide-in-from-top-1">{error}</div>}
        
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 ml-1">Official Email</label>
            <input 
              type="email" 
              required
              placeholder={`Enter ${loginType} email...`}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-300 font-medium text-slate-800"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 ml-1">Password</label>
            <input 
              type="password" 
              required
              placeholder="••••••••"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-300 font-medium text-slate-800"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-primary hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-md shadow-blue-500/20 disabled:opacity-70 active:scale-95 capitalize"
          >
            {loading ? 'Authenticating...' : `${loginType} Login`}
          </button>
        </form>
        
        <div className="mt-6 flex flex-col gap-4 items-center">
          <div className="text-center text-sm text-slate-600 font-medium">
            New to CollegeHours? <Link to="/signup" className="text-primary font-bold hover:underline">Create Account</Link>
          </div>
          
          <div className="w-full h-px bg-slate-100"></div>

          <button 
            onClick={() => { setLoginType('admin'); setError(''); }}
            className={`text-[10px] font-bold uppercase tracking-widest transition-colors ${
              loginType === 'admin' ? 'text-slate-900 underline' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            System Admin Portal
          </button>
        </div>
      </div>
    </div>
  );
}
