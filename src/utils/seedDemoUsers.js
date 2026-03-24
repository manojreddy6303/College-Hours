import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

const demoAccounts = [
  { email: 'admin@demo.com', password: 'demo1234', role: 'admin', name: 'Demo Admin' },
  { email: 'faculty@demo.com', password: 'demo1234', role: 'faculty', name: 'Dr. Ramesh Kumar' },
  { email: 'student@demo.com', password: 'demo1234', role: 'student', name: 'Ravi Teja' },
  { email: 'feestaff@demo.com', password: 'demo1234', role: 'staff', subRole: 'fee_staff', name: 'Lakshmi Devi' },
  { email: 'complaintstaff@demo.com', password: 'demo1234', role: 'staff', subRole: 'complaint_staff', name: 'Suresh Babu' },
  { email: 'transport@demo.com', password: 'demo1234', role: 'staff', subRole: 'transportation_staff', name: 'Venkat Rao' },
  { email: 'canteen@demo.com', password: 'demo1234', role: 'staff', subRole: 'canteen_staff', name: 'Anand Kumar' },
  { email: 'attendance@demo.com', password: 'demo1234', role: 'staff', subRole: 'attendance_staff', name: 'Meena Reddy' },
  { email: 'exam@demo.com', password: 'demo1234', role: 'staff', subRole: 'exam_staff', name: 'Prasad Sharma' }
];

export async function seedUsers() {
  for (const acc of demoAccounts) {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, acc.email, acc.password);
      const uid = userCredential.user.uid;
      
      const userData = {
        uid,
        name: acc.name,
        email: acc.email,
        role: acc.role,
        createdAt: new Date().toISOString()
      };
      
      if (acc.subRole) {
        userData.subRole = acc.subRole;
      }
      
      await setDoc(doc(db, 'users', uid), userData);
      console.log(`Created user: ${acc.email}`);
    } catch (err) {
      console.error(`Error creating ${acc.email} (it may already exist):`, err.message);
    }
  }
}
