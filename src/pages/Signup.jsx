import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import AnimatedLogo from '../components/AnimatedLogo';

const DEPARTMENTS = [
  'Computer Science and Engineering',
  'Information Technology',
  'Electronics and Communication Engineering',
  'Electrical and Electronics Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Artificial Intelligence and Data Science',
  'Business Administration'
];

export default function Signup() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    department: '',
    password: '',
    confirmPassword: '',
    role: 'student'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const needsDepartment = formData.role === 'student' || formData.role === 'faculty';

  const handleSignup = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      return setError('Passwords do not match');
    }
    if (needsDepartment && !formData.department) {
      return setError('Please select a department');
    }
    setError('');
    setLoading(true);
    
    try {
      const userCred = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      
      const userData = {
        uid: userCred.user.uid,
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        department: needsDepartment ? formData.department : null,
        role: formData.role, 
        subRole: null,      
        createdAt: new Date().toISOString()
      };
      
      await setDoc(doc(db, 'users', userCred.user.uid), userData);
      navigate('/login');
    } catch (err) {
      setError('Failed to create an account: ' + err.message);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-page-bg py-10">
      <div className="card w-full max-w-md p-8 shadow-md">
        <div className="text-center mb-6 flex flex-col items-center">
          <AnimatedLogo className="w-12 h-12 mb-3" />
          <h1 className="text-4xl mb-2 flex justify-center w-full" style={{ fontFamily: "'Lobster', cursive" }}>
            <span className="text-[#E62C27]">College</span>
            <span className="text-[#1685C8]">Hours</span>
          </h1>
          <p className="text-slate-500 font-medium text-sm">Join CollegeHours today.</p>
        </div>
        
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-6">{error}</div>}
        
        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input type="text" name="name" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={formData.name} onChange={handleChange} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input type="email" name="email" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={formData.email} onChange={handleChange} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
            <input type="tel" name="phone" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={formData.phone} onChange={handleChange} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Select Primary Role</label>
            <select 
              name="role" 
              required 
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none bg-white font-medium" 
              value={formData.role} 
              onChange={handleChange}
            >
              <option value="student">Student</option>
              <option value="faculty">Faculty</option>
              <option value="staff">Staff</option>
            </select>
            <p className="text-[10px] text-slate-500 mt-1 italic">* Admin will assign specific sub-roles after registration.</p>
          </div>

          {needsDepartment && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Department</label>
              <select 
                name="department" 
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none bg-white font-medium" 
                value={formData.department} 
                onChange={handleChange}
              >
                <option value="">— Select Department —</option>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input type="password" name="password" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={formData.password} onChange={handleChange} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Confirm Password</label>
            <input type="password" name="confirmPassword" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={formData.confirmPassword} onChange={handleChange} />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-primary hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-70 mt-4">
            {loading ? 'Signing up...' : 'Sign Up'}
          </button>
        </form>
        
        <div className="mt-6 text-center text-sm text-slate-600">
          Already have an account? <Link to="/login" className="text-primary font-medium hover:underline">Log in</Link>
        </div>
      </div>
    </div>
  );
}
