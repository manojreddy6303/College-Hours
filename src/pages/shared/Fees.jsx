import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, where, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiPlus, FiEdit2, FiAlertCircle, FiPieChart } from 'react-icons/fi';
import { FaRupeeSign } from 'react-icons/fa';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { clsx } from 'clsx';

export default function Fees() {
  const { userData } = useAuth();
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Dashboard Summary State
  const [summary, setSummary] = useState({ collectedThisMonth: 0, totalPending: 0, defaulters: 0 });
  
  // Form State
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [studentUid, setStudentUid] = useState('');
  const [studentName, setStudentName] = useState('');
  const [feeType, setFeeType] = useState('Tuition');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  
  // Quick Edit State
  const [editingStatus, setEditingStatus] = useState(null);
  const [editableValues, setEditableValues] = useState({});

  const isFeeStaff = userData?.role === 'staff' && userData?.subRole === 'fee_staff';
  const isStudent = userData?.role === 'student';
  const isFaculty = userData?.role === 'faculty';

  useEffect(() => {
    if (!userData) return;
    
    let q;
    if (isStudent) {
      q = query(collection(db, 'fees'), where('studentUid', '==', userData.uid));
    } else if (isFeeStaff || isFaculty || userData?.role === 'admin') {
      // Fee staff and faculty see all
      q = query(collection(db, 'fees'), orderBy('dueDate', 'desc'));
    } else {
      setLoading(false); return;
    }
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Manual sort for student to bypass index requirement
      if (isStudent) {
        data.sort((a, b) => {
          const dateA = a.dueDate ? new Date(a.dueDate) : 0;
          const dateB = b.dueDate ? new Date(b.dueDate) : 0;
          return dateB - dateA;
        });
      }

      setFees(data);
      
      // Compute dashboard summary for staff
      let collected = 0;
      let pending = 0;
      let defaultersCount = new Set();
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();

      data.forEach(fee => {
         if (fee.status === 'paid' && fee.paidDate) {
            const paidD = new Date(fee.paidDate);
            if (paidD.getMonth() === currentMonth && paidD.getFullYear() === currentYear) {
               collected += fee.paidAmount || fee.amount;
            }
         }
         if (fee.status === 'unpaid' || fee.status === 'partial') {
            const amtLeft = (Number(fee.totalAmount || fee.amount) || 0) - (Number(fee.paidAmount) || 0);
            pending += amtLeft;
            const due = new Date(fee.dueDate);
            if (due < new Date()) {
               defaultersCount.add(fee.studentUid);
            }
         }
      });
      
      setSummary({ collectedThisMonth: collected, totalPending: pending, defaulters: defaultersCount.size });
      setLoading(false);
    });
    return () => unsubscribe();
  }, [userData, isStudent, isFeeStaff, isFaculty]);

  const openForm = (fee = null) => {
     if (fee) {
       setEditingId(fee.id);
       setStudentUid(fee.studentUid);
       setStudentName(fee.studentName);
       setFeeType(fee.feeType);
       setAmount(fee.amount.toString());
       setDueDate(fee.dueDate);
     } else {
       setEditingId(null);
       setStudentUid(''); setStudentName(''); setAmount(''); setDueDate(''); setFeeType('Tuition');
     }
     setShowForm(true);
  };

  const closeForm = () => {
      setShowForm(false);
      setEditingId(null);
  };

  const handleSaveFee = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
         await updateDoc(doc(db, 'fees', editingId), {
           studentUid, studentName, feeType, amount: Number(amount), dueDate,
           updatedBy: userData.name, updatedAt: serverTimestamp()
         });
      } else {
         await addDoc(collection(db, 'fees'), {
           studentUid,
           studentName,
           feeType,
           amount: Number(amount),
           dueDate,
           status: 'unpaid',
           paidAmount: 0,
           receiptNumber: null,
           updatedBy: userData.name,
           createdAt: serverTimestamp()
         });
      }
      closeForm();
    } catch (err) {
      console.error("Error creating/editing fee record:", err);
    }
  };

  const startInlineEdit = (fee) => {
     setEditingStatus(fee.id);
     setEditableValues({
        status: fee.status,
        paidAmount: fee.paidAmount || 0,
        receiptNumber: fee.receiptNumber || ''
     });
  };

  const handleSaveInline = async (feeId) => {
     try {
        const updateData = {
           status: editableValues.status,
           paidAmount: Number(editableValues.paidAmount),
           receiptNumber: editableValues.receiptNumber,
           updatedBy: userData.name,
           updatedAt: serverTimestamp()
        };
        if (editableValues.status === 'paid' && editableValues.paidAmount > 0) {
           updateData.paidDate = new Date().toISOString();
        }
        await updateDoc(doc(db, 'fees', feeId), updateData);
        setEditingStatus(null);
     } catch (err) {
        console.error("error updating inline", err);
     }
  };

  const getStatusBadge = (status) => {
    if (status === 'paid') return <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-bold uppercase">Paid</span>;
    if (status === 'partial') return <span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-xs font-bold uppercase">Partial</span>;
    return <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-xs font-bold uppercase">Unpaid</span>;
  };

  if (loading) return <div>Loading...</div>;

  // Student Donut Chart logic
  const studentTotalPaid = fees.filter(f => f.status === 'paid' || f.status === 'partial').reduce((acc, curr) => acc + (Number(curr.paidAmount) || 0), 0);
  const studentTotalPending = fees.reduce((acc, curr) => {
     if (curr.status === 'unpaid' || curr.status === 'partial') return acc + ((Number(curr.totalAmount || curr.amount) || 0) - (Number(curr.paidAmount) || 0));
     return acc;
  }, 0);
  const studentChartData = [
     { name: 'Paid Amount', value: studentTotalPaid, color: '#22c55e' },
     { name: 'Pending Balance', value: studentTotalPending, color: '#f43f5e' }
  ];

  const renderDonut = (data) => (
     <ResponsiveContainer width="100%" height={200}>
        <PieChart>
           <Pie data={data} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
              {data.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
           </Pie>
           <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
           <Legend verticalAlign="middle" align="right" layout="vertical" iconType="circle" />
        </PieChart>
     </ResponsiveContainer>
  );

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border">
        <div>
           <h1 className="text-2xl font-bold text-slate-900">Fee Management</h1>
           <p className="text-slate-500 mt-1">Track and manage student payments securely.</p>
        </div>
        {isFeeStaff && !showForm && (
          <button 
            onClick={() => openForm()}
            className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm"
          >
            <FiPlus /> Add Fee Record
          </button>
        )}
      </div>

      {isFeeStaff && !showForm && (
         <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
            <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
               <div className="card p-5 border-t-4 border-t-emerald-500 flex flex-col justify-center">
                  <h3 className="text-slate-500 text-sm font-semibold">Collected This Month</h3>
                  <p className="text-3xl font-bold text-slate-900 mt-2">₹{summary.collectedThisMonth.toLocaleString()}</p>
               </div>
               <div className="card p-5 border-t-4 border-t-blue-500 flex flex-col justify-center">
                  <h3 className="text-slate-500 text-sm font-semibold">Total Pending Dues</h3>
                  <p className="text-3xl font-bold text-slate-900 mt-2">₹{summary.totalPending.toLocaleString()}</p>
               </div>
               <div className="card p-5 border-t-4 border-t-red-500 flex flex-col justify-center">
                  <h3 className="text-slate-500 text-sm font-semibold">Defaulters (Overdue)</h3>
                  <p className="text-3xl font-bold text-slate-900 mt-2 text-red-600 flex items-center gap-2">
                     <FiAlertCircle /> {summary.defaulters}
                  </p>
               </div>
            </div>
            <div className="card p-4 flex flex-col items-center justify-center">
               <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2 w-full text-left">Cash Flow Distribution</h3>
               {renderDonut([
                  { name: 'Collected', value: summary.collectedThisMonth, color: '#10b981' },
                  { name: 'Pending', value: summary.totalPending, color: '#3b82f6' }
               ])}
            </div>
         </div>
      )}

      {isStudent && studentTotalPaid + studentTotalPending > 0 && (
         <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="md:col-span-1 card p-5 border-l-4 border-l-primary flex flex-col items-center justify-center">
               <h3 className="text-slate-600 text-sm font-bold w-full mb-1 flex items-center gap-2"><FiPieChart /> Payment Overview</h3>
               {renderDonut(studentChartData)}
            </div>
            <div className="md:col-span-2 grid grid-cols-2 gap-4">
               <div className="card p-6 flex flex-col justify-center bg-gradient-to-br from-green-50 to-white">
                  <h3 className="text-green-700 text-sm font-bold uppercase tracking-wide">Total Paid</h3>
                  <p className="text-4xl font-black text-green-900 mt-2 tracking-tight">₹{Number(studentTotalPaid || 0).toLocaleString()}</p>
               </div>
               <div className="card p-6 flex flex-col justify-center bg-gradient-to-br from-red-50 to-white">
                  <h3 className="text-red-700 text-sm font-bold uppercase tracking-wide">Pending Balance</h3>
                  <p className="text-4xl font-black text-red-900 mt-2 tracking-tight">₹{Number(studentTotalPending || 0).toLocaleString()}</p>
               </div>
            </div>
         </div>
      )}

      {showForm && isFeeStaff && (
        <div className="card p-6 border-l-4 border-l-primary animate-in fade-in slide-in-from-top-4 shadow-sm">
          <h2 className="text-lg font-bold mb-5">{editingId ? 'Edit Initial Fee Data' : 'New Fee Record'}</h2>
          <form onSubmit={handleSaveFee} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Student UID</label>
                <input type="text" required placeholder="e.g. j12h3b1j2..." className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={studentUid} onChange={e => setStudentUid(e.target.value)} />
              </div>
              <div className="lg:col-span-3">
                <label className="block text-sm font-medium text-slate-700 mb-1">Student Name</label>
                <input type="text" required placeholder="Full Name" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={studentName} onChange={e => setStudentName(e.target.value)} />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Fee Type</label>
                <select className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none bg-white" value={feeType} onChange={e => setFeeType(e.target.value)}>
                  <option>Tuition</option>
                  <option>Hostel</option>
                  <option>Transport</option>
                  <option>Library</option>
                  <option>Exam</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="lg:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-1">Amount (₹)</label>
                <input type="number" required min="1" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={amount} onChange={e => setAmount(e.target.value)} />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Due Date</label>
                <input type="date" required className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none" value={dueDate} onChange={e => setDueDate(e.target.value)} />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 mt-4">
              <button type="button" onClick={closeForm} className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium transition-colors">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm">Save Record</button>
            </div>
          </form>
        </div>
      )}

      <div className="card overflow-hidden border-t-4 border-t-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-600 border-b border-card-border">
              <tr>
                {!isStudent && <th className="px-6 py-4 font-semibold">Student Name (UID)</th>}
                <th className="px-6 py-4 font-semibold">Details</th>
                <th className="px-6 py-4 font-semibold">Amount / Due Date</th>
                <th className="px-6 py-4 font-semibold">Status / Paid Info</th>
                {isFeeStaff && <th className="px-6 py-4 font-semibold text-right">Settings</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border text-slate-800">
              {fees.length === 0 && (
                <tr><td colSpan="6" className="p-10 text-center text-slate-500 italic">No fee records found.</td></tr>
              )}
              {fees.map(fee => {
                const isOverdue = fee.dueDate ? (new Date(fee.dueDate) < new Date() && fee.status !== 'paid') : false;
                return (
                <tr key={fee.id} className={clsx("hover:bg-slate-50 transition-colors", isOverdue && 'bg-red-50/30')}>
                  {!isStudent && (
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900">{fee.studentName || 'Unknown Student'}</div>
                      <div className="text-xs text-slate-500 font-mono mt-1 bg-slate-100 px-1 py-0.5 rounded inline-block">{fee.studentUid || 'NO-UID'}</div>
                    </td>
                  )}
                  <td className="px-6 py-4">
                     <span className="font-bold bg-slate-100 px-2.5 py-1 text-slate-700 rounded-md tracking-wide text-xs uppercase">{(fee.feeType || 'General')} Fee</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-900 text-base">₹{Number(fee.totalAmount || fee.amount || 0).toLocaleString()}</div>
                    <div className={clsx("text-xs font-semibold mt-1", isOverdue ? 'text-red-600' : 'text-slate-500')}>
                       Due: {fee.dueDate ? new Date(fee.dueDate).toLocaleDateString() : 'N/A'}
                    </div>
                  </td>
                  
                  {/* Status Cell - Editable inline for Fee Staff */}
                  <td className="px-6 py-4">
                    {editingStatus === fee.id ? (
                       <div className="flex flex-col gap-2 p-2 bg-slate-100 rounded-lg shadow-inner w-64 border border-slate-200">
                          <select className="text-xs p-1.5 rounded border border-slate-300" value={editableValues.status} onChange={e => setEditableValues({...editableValues, status: e.target.value})}>
                            <option value="unpaid">Unpaid</option>
                            <option value="partial">Partial</option>
                            <option value="paid">Paid</option>
                          </select>
                          <input type="number" placeholder="Paid Amount" className="text-xs p-1.5 rounded border border-slate-300" value={editableValues.paidAmount} onChange={e => setEditableValues({...editableValues, paidAmount: e.target.value})} />
                          <input type="text" placeholder="Receipt Number (Optional)" className="text-xs p-1.5 rounded border border-slate-300 uppercase font-mono" value={editableValues.receiptNumber} onChange={e => setEditableValues({...editableValues, receiptNumber: e.target.value})} />
                          <div className="flex justify-end gap-2 mt-1">
                            <button onClick={() => setEditingStatus(null)} className="text-[10px] uppercase font-bold text-slate-500">Cancel</button>
                            <button onClick={() => handleSaveInline(fee.id)} className="text-[10px] uppercase font-bold text-primary bg-blue-50 px-2 py-1 rounded">Save</button>
                          </div>
                       </div>
                    ) : (
                       <div className="flex flex-col items-start gap-1">
                         {getStatusBadge(fee.status)}
                         {(fee.status === 'paid' || fee.status === 'partial') && (
                            <div className="text-xs text-slate-600 mt-1">
                                Paid: <span className="font-bold text-slate-800">₹{Number(fee.paidAmount || 0).toLocaleString()}</span>
                                {fee.receiptNumber && <div className="text-[10px] font-mono bg-slate-100 px-1 py-0.5 rounded mt-1 border">INV: {fee.receiptNumber}</div>}
                            </div>
                         )}
                       </div>
                    )}
                  </td>
                  
                  {isFeeStaff && (
                    <td className="px-6 py-4 text-right">
                       <div className="flex items-center justify-end gap-2">
                         <button onClick={() => openForm(fee)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors" title="Edit Initial Data"><FiEdit2 size={16}/></button>
                         {editingStatus !== fee.id && (
                            <button onClick={() => startInlineEdit(fee)} className="text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded transition-colors uppercase tracking-wider">
                              Update Payment
                            </button>
                         )}
                       </div>
                    </td>
                  )}
                </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
