import { collection } from 'firebase/firestore';
import { db } from '../firebase';

export const collections = {
  users: collection(db, 'users'),
  announcements: collection(db, 'announcements'),
  deadlines: collection(db, 'deadlines'),
  questions: collection(db, 'questions'),
  complaints: collection(db, 'complaints'),
  fees: collection(db, 'fees'),
  timetable: collection(db, 'timetable'),
  attendance: collection(db, 'attendance'),
  examResults: collection(db, 'examResults'),
  transportation: collection(db, 'transportation'),
  canteen: collection(db, 'canteen'),
  lostFound: collection(db, 'lostFound'),
};
