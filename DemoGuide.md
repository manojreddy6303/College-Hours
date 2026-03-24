# CollegeHours - Hackathon Demo Guide

## 1. Firebase Configuration
Open `src/firebase.js`. Ensure your Firebase keys are set correctly:

```js
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

## 2. Running Locally
Ensure you have all dependencies (including `recharts` and `date-fns`):
```bash
npm install
npm run dev
```

## 3. Demo Accounts (Password for all: `demo1234`)
- **Admin**: `admin@demo.com` (System Admin)
- **Faculty**: `faculty@demo.com` (Dr. Ramesh Kumar)
- **Student**: `student@demo.com` (Ravi Teja)
- **Fee Staff**: `feestaff@demo.com` (Lakshmi Devi)
- **Transport Staff**: `transport@demo.com` (Venkat Rao)
- **Canteen Staff**: `canteen@demo.com` (Anand Kumar)

---

## 4. The 3-Minute Hackathon Demo Script (Step-by-Step)

**[0:00 - 0:30] Introduction & Student Perspective**
- *Log in as `student@demo.com`.*
- **Say**: "Welcome to CollegeHours, a comprehensive, role-based college operating system. Right now, I'm logged in as a student, Ravi. Immediately on the Home Dashboard, Ravi sees his pending fees, upcoming deadlines, and academic alerts perfectly summarized."
- *Click Attendance.*
- **Say**: "In the Attendance module, we use high-performance SVGs to render dynamic circular progress rings. You can see Ravi's exact percentages color-coded by performance."

**[0:30 - 1:15] Financials & Academics**
- *Click Fees.*
- **Say**: "For fees, we've integrated live Donut Charts breaking down exactly what he has paid versus what is pending."
- *Click Results.*
- **Say**: "And under Exam Results, customized bar charts render his grades across different subjects, making academic tracking visually instantaneous."

**[1:15 - 1:45] The Non-Academic Operations**
- *Click Canteen.*
- **Say**: "The system extends beyond academics. Students can view the live Canteen menu categorizing vegetarian items and tracking real-time availability."
- *Click Transport.*
- **Say**: "While the transportation layer shows dynamic, expandable cards mapping bus routes, driver contacts, and exact timings."

**[1:45 - 2:30] Faculty & Staff Access Control**
- *Log out and log in as `faculty@demo.com`.*
- **Say**: "The magic of CollegeHours is strictly enforced Role-Based Access Control via Firestore. For Faculty, the entire interface transforms. Dr. Ramesh sees his posted announcements and unanswered Q&A tickets."
- *Log out and log in as `feestaff@demo.com`.*
- **Say**: "And for operational Staff, they only get the keys to their specific kingdom. The Fee Staff dashboard displays total revenue collected and isolates overdue defaulters."

**[2:30 - 3:00] Admin Portal & Closing**
- *Log out and log in as `admin@demo.com`.*
- **Say**: "Finally, at the top is the Admin. From here, administrators have god-view statistics and can dynamically reassign any of our 8 sub-roles on the fly. CollegeHours perfectly isolates data, scales to any college size, and operates fully in real-time."

---

## 5. Features Built (14 Core Modules)
1. **Home Dashboard** (Animated Role-based Stats)
2. **Announcements** (Urgent/Important Priority Tags)
3. **Deadlines** (Auto-calculated timelines)
4. **Q&A Board** (Resolved/Unresolved Filtering)
5. **Complaints** (Categorical tracking)
6. **Fees** (`recharts` Donut Charts, Inline Edits)
7. **Timetable** (Weekly Grid Interface)
8. **Attendance** (SVG Circular Progress Rings)
9. **Exam Results** (`recharts` Bar Charts, Class Averages)
10. **Transportation** (Expandable timeline arrays)
11. **Canteen** (Menu categorization & Veg Indicators)
12. **Lost & Found** (Image support & Claim workflows)
13. **Profile Settings** (Centralized Info Editor)
14. **User Management** (Real-time RBAC Switcher)
