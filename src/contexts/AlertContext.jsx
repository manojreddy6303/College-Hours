import React, { createContext, useContext, useState, useEffect } from 'react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';

const AlertContext = createContext();

export const useAlerts = () => useContext(AlertContext);

export const AlertProvider = ({ children }) => {
  const { userData } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dismissedAlerts, setDismissedAlerts] = useState(() => {
    const saved = localStorage.getItem('collegeHoursDismissedAlerts');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Only keep dismissals from today
        const today = new Date().toISOString().split('T')[0];
        if (parsed.date === today) return parsed.ids || [];
      } catch (e) { return []; }
    }
    return [];
  });

  const isStudent = userData?.role === 'student';

  useEffect(() => {
    if (!isStudent || !userData) {
      setAlerts([]);
      setLoading(false);
      return;
    }

    const fetchAndAnalyze = async () => {
      setLoading(true);
      try {
        const dbOptions = [
          getDocs(query(collection(db, 'attendance'), where('studentUid', '==', userData.uid))),
          getDocs(query(collection(db, 'fees'), where('studentUid', '==', userData.uid))),
          getDocs(collection(db, 'deadlines')),
          getDocs(query(collection(db, 'leaveRequests'), where('studentId', '==', userData.uid))),
          getDocs(query(collection(db, 'examResults'), where('studentUid', '==', userData.uid))),
          getDocs(collection(db, 'placements'))
        ];

        const [attSnap, feesSnap, deadlinesSnap, leavesSnap, resultsSnap, placSnap] = await Promise.all(dbOptions.map(p => p.catch(() => ({docs:[]} ))));

        const now = new Date();
        const rawAlerts = [];
        let idCounter = 0;

        const addAlert = (type, title, message) => {
          rawAlerts.push({ id: `alert_${idCounter++}`, type, title, message, rawType: type });
        };

        // 1. Attendance
        const attDocs = attSnap.docs.map(d => d.data());
        const subjects = [...new Set(attDocs.map(a => a.subject))];
        subjects.forEach(subj => {
          const sDocs = attDocs.filter(a => a.subject === subj);
          const totalClasses = sDocs.length;
          const attendedClasses = sDocs.filter(a => ['present', 'late'].includes(a.status)).length;
          const pct = Math.round((attendedClasses / totalClasses) * 100);
          const classesNeeded = Math.ceil((0.75 * totalClasses - attendedClasses) / 0.25);

          if (pct < 65) {
             addAlert('critical', 'Critically Low Attendance', `Your attendance in ${subj} is ${pct}% — critically low. You must attend the next ${classesNeeded} classes continuously to avoid detention.`);
          } else if (pct >= 65 && pct < 75) {
             addAlert('warning', 'Low Attendance Warning', `Your attendance in ${subj} is ${pct}% — below 75%. You need to attend ${classesNeeded} more classes to reach the safe zone.`);
          } else if (pct >= 85) {
             addAlert('info', 'Excellent Attendance', `Great job! Your attendance in ${subj} is ${pct}% — well above required.`);
          }
        });

        // 2. Fees
        const feesDocs = feesSnap.docs.map(d => d.data());
        let allPaid = true;
        feesDocs.forEach(fee => {
          if (fee.status !== 'paid') allPaid = false;
          const dueDate = fee.dueDate?.toDate ? fee.dueDate.toDate() : new Date(fee.dueDate || now);
          const daysToDue = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));
          
          if (fee.status === 'unpaid') {
            if (daysToDue <= 7) {
              addAlert('critical', 'Urgent Fee Due', `Your ${fee.type || 'Fee'} of ₹${fee.amount} is due on ${dueDate.toLocaleDateString()} — pay immediately to avoid penalty.`);
            } else if (daysToDue <= 30) {
              addAlert('warning', 'Upcoming Fee', `Your ${fee.type || 'Fee'} of ₹${fee.amount} is due on ${dueDate.toLocaleDateString()}.`);
            }
          } else if (fee.status === 'partial') {
            addAlert('warning', 'Partial Fee Pending', `Your ${fee.type || 'Fee'} is partially paid. Remaining: ₹${fee.amount || 'balance'}.`);
          }
        });
        if (feesDocs.length > 0 && allPaid) {
           addAlert('info', 'Fees Cleared', 'All your fees are cleared. No pending dues.');
        }

        // 3. Deadlines
        const dlnDocs = deadlinesSnap.docs.map(d => d.data());
        dlnDocs.forEach(dln => {
          const dueDate = dln.dueDate?.toDate ? dln.dueDate.toDate() : new Date(dln.dueDate || now);
          const diffMs = dueDate - now;
          const hoursToDue = diffMs / (1000 * 60 * 60);
          const daysToDue = hoursToDue / 24;
          
          if (diffMs > 0) {
            if (hoursToDue <= 24) {
              addAlert('critical', 'Deadline Tomorrow', `${dln.title || 'Assignment'} is due tomorrow at ${dueDate.toLocaleTimeString()} — submit immediately.`);
            } else if (daysToDue <= 3) {
              addAlert('warning', 'Upcoming Deadline', `${dln.title || 'Assignment'} is due in ${Math.ceil(daysToDue)} days on ${dueDate.toLocaleDateString()}.`);
            } else if (daysToDue <= 7) {
              addAlert('tip', 'Deadline approaching', `Upcoming: ${dln.title || 'Assignment'} due on ${dueDate.toLocaleDateString()} — start preparing.`);
            }
          }
        });

        // 4. Leave Requests
        const leavesDocs = leavesSnap.docs.map(d => d.data());
        leavesDocs.forEach(leave => {
          const createdAt = leave.createdAt?.toDate ? leave.createdAt.toDate() : new Date(leave.createdAt || now);
          const diffDays = (now - createdAt) / (1000 * 60 * 60 * 24);
          
          if (leave.status === 'Pending' && diffDays > 3) {
            addAlert('warning', 'Leave Request Pending', `Your leave request from ${leave.fromDate} to ${leave.toDate} is still pending approval.`);
          } else if (leave.status === 'Approved') {
             // Mock reviewedAt check if undefined, assume recent for demo if < 3 days diff of createdAt
             addAlert('info', 'Leave Approved', `Your leave request has been approved by your Dept Attendance Incharge.`);
          } else if (leave.status === 'Rejected') {
             addAlert('critical', 'Leave Rejected', `Your leave request was rejected. Reason: ${leave.advisorRemark || 'Not provided'}`);
          }
        });

        // 5. Results
        const resDocs = resultsSnap.docs.map(d => d.data());
        let totalPct = 0;
        resDocs.forEach(res => {
           let pct = 0;
           if (res.maxMarks && res.marks) {
             pct = (parseFloat(res.marks) / parseFloat(res.maxMarks)) * 100;
           } else if (res.percentage) {
             pct = parseFloat(res.percentage);
           }
           totalPct += pct;
           
           if (pct < 40 && pct > 0) {
              addAlert('critical', 'Failing Grade', `You have failed ${res.subject} with ${res.marks}/${res.maxMarks}. Please meet your faculty immediately.`);
           } else if (pct >= 40 && pct <= 59) {
              addAlert('warning', 'Low Score Warning', `Your score in ${res.subject} is ${res.marks}/${res.maxMarks} — consider improving before finals.`);
           }
        });
        if (resDocs.length > 0) {
           const avg = totalPct / resDocs.length;
           if (avg > 80) addAlert('info', 'Excellent Academics', `Excellent academic performance! Your average score is ${Math.round(avg)}%.`);
        }

        // 6. Placements
        const placDocs = placSnap.docs.map(d => d.data());
        placDocs.forEach(p => {
           const postedAt = p.createdAt?.toDate ? p.createdAt.toDate() : new Date(p.createdAt || p.postedAt || now);
           const diffDays = (now - postedAt) / (1000 * 60 * 60 * 24);
           if (diffDays <= 3) {
              addAlert('tip', 'New Placement Drive', `New placement drive: ${p.companyName || p.company} — Last date to apply: ${p.deadline || 'Soon'}. Check Placements module.`);
           }
        });

        if (rawAlerts.length === 0) {
           addAlert('info', 'All Good', 'Everything looks great! No alerts for today.');
           setAlerts(rawAlerts);
           setLoading(false);
           return;
        }

        // AI Enhancement via cache or API
        const sessionCacheKey = 'collegeHoursAIEnhancedAlerts';
        const cached = sessionStorage.getItem(sessionCacheKey);
        const rawHash = JSON.stringify(rawAlerts.map(a => a.message));
        
        let finalAlerts = rawAlerts;

        if (cached) {
           try {
             const parsedCache = JSON.parse(cached);
             if (parsedCache.rawHash === rawHash) {
               finalAlerts = parsedCache.alerts;
             }
           } catch (e) {}
        }
        
        if (finalAlerts === rawAlerts) {
           // Call Groq AI via proxy to enhance
           try {
             const systemPrompt = `You are CollegeHours AI. You have been given a list of raw alert messages for a college student. Rewrite each alert message to be more personalized, encouraging, and actionable. Keep each message under 2 sentences. Be warm and supportive — never harsh or scary even for critical alerts. Address the student by their first name: ${userData.name.split(' ')[0]}. Return ONLY a JSON array of objects with fields: type, title, message. Do not add any extra text outside the JSON array or markdown formatting. Avoid using backticks.`;
             
             const res = await fetch('/api/groq/openai/v1/chat/completions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  model: 'llama-3.3-70b-versatile',
                  messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: JSON.stringify(rawAlerts) }
                  ],
                  temperature: 0.7,
                  max_tokens: 2000
                })
             });
             
             if (res.ok) {
               const data = await res.json();
               let text = data.choices[0].message.content;
               // Try to extract JSON if markdown wrapped
               if (text.includes('[')) {
                 text = text.substring(text.indexOf('['), text.lastIndexOf(']') + 1);
               }
               const aiAlerts = JSON.parse(text);
               
               // Map IDs back based on array index (assuming AI returns same length and order)
               finalAlerts = aiAlerts.map((aiA, i) => ({
                  id: rawAlerts[i]?.id || `alert_${i}`,
                  rawType: rawAlerts[i]?.type || 'info', // Keep original severity
                  type: rawAlerts[i]?.type || 'info',
                  title: aiA.title,
                  message: aiA.message
               }));
               
               sessionStorage.setItem(sessionCacheKey, JSON.stringify({
                 rawHash,
                 alerts: finalAlerts
               }));
             }
           } catch (err) {
             console.error("AI Alert Enhancement Failed, using raw alerts:", err);
           }
        }

        // Apply dismissals
        const visibleAlerts = finalAlerts.filter(a => !dismissedAlerts.includes(a.id));
        setAlerts(visibleAlerts);
        setLoading(false);

      } catch (err) {
        console.error("Failed to generate predictive alerts:", err);
        setLoading(false);
      }
    };

    fetchAndAnalyze();
  }, [userData, isStudent, dismissedAlerts]);

  const dismissAlert = (id) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
    setDismissedAlerts(prev => {
      const updated = [...prev, id];
      const today = new Date().toISOString().split('T')[0];
      localStorage.setItem('collegeHoursDismissedAlerts', JSON.stringify({ date: today, ids: updated }));
      return updated;
    });
  };

  const unreadCount = alerts.filter(a => ['critical', 'warning'].includes(a.type || a.rawType)).length;

  return (
    <AlertContext.Provider value={{ alerts, loading, dismissAlert, unreadCount }}>
      {children}
    </AlertContext.Provider>
  );
};
