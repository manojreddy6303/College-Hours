const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// Initialize Firebase Admin (Using the service account key created earlier)
const serviceAccountPath = path.resolve(__dirname, 'serviceAccountKey.json');
if (!fs.existsSync(serviceAccountPath)) {
  console.error("Missing serviceAccountKey.json. Please ensure it exists.");
  process.exit(1);
}

const serviceAccount = require(serviceAccountPath);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();
const auth = admin.auth();

// A helper to create timestamps x hours/days ago
const timeAgo = (days, hours = 0) => {
   const date = new Date();
   date.setDate(date.getDate() - days);
   date.setHours(date.getHours() - hours);
   return admin.firestore.Timestamp.fromDate(date);
};

// A helper to create timestamps x days in the future
const timeFuture = (days) => {
   const date = new Date();
   date.setDate(date.getDate() + days);
   return admin.firestore.Timestamp.fromDate(date);
};

const clearCollection = async (collectionPath) => {
   const ref = db.collection(collectionPath);
   const snapshot = await ref.get();
   const batch = db.batch();
   snapshot.forEach(doc => {
      batch.delete(doc.ref);
   });
   if (!snapshot.empty) await batch.commit();
   console.log(`Cleared ${collectionPath}`);
};

async function seedHackathonData() {
  try {
    console.log("Starting Hackathon Seeding Process...");

    // 1. Setup specific users to match prompt
    const usersList = await auth.listUsers();
    
    let studentUser = usersList.users.find(u => u.email === 'student@demo.com');
    let facultyUser = usersList.users.find(u => u.email === 'faculty@demo.com');
    let staffUser = usersList.users.find(u => u.email === 'feestaff@demo.com');

    if (!studentUser || !facultyUser) {
       console.error("Base demo accounts missing. Ensure seedDemoAccounts.cjs was run.");
       return;
    }

    const raviUid = studentUser.uid;
    const rameshUid = facultyUser.uid;

    await db.collection('users').doc(raviUid).update({ name: 'Ravi Teja', phone: '+91 9876543210' });
    await db.collection('users').doc(rameshUid).update({ name: 'Dr. Ramesh Kumar' });
    
    const priyaUid = "priya_sharma_dummy_123";

    // Clear target collections
    const collectionsToClear = [
       'announcements', 'deadlines', 'complaints', 
       'fees', 'timetable', 'attendance', 'examResults', 
       'transportation', 'canteen', 'lostfound'
    ];
    for(let col of collectionsToClear) {
       await clearCollection(col);
    }

    // 2. Announcements
    const announcements = [
       { title: "Mid Semester Exam Schedule Released", priority: "urgent", description: "Mid semester examinations will be held from 28th April to 5th May 2026. Hall tickets mandatory. No entry without hall ticket.", facultyName: "Dr. Ramesh Kumar", facultyUid: rameshUid, createdAt: timeAgo(0, 2) },
       { title: "Web Development Assignment Submission Deadline", priority: "important", description: "Unit 3 assignment on React components due this Friday. Submit via college portal only. Late submissions not accepted.", facultyName: "Dr. Ramesh Kumar", facultyUid: rameshUid, createdAt: timeAgo(1) },
       { title: "Campus WiFi Maintenance This Saturday", priority: "normal", description: "Campus WiFi down for maintenance Saturday 10am to 2pm. Download study materials before that time.", facultyName: "Dr. Ramesh Kumar", facultyUid: rameshUid, createdAt: timeAgo(2) },
       { title: "Guest Lecture on AI by Google India Engineer", priority: "important", description: "Guest lecture by Mr. Suresh Reddy from Google India, Seminar Hall A, Thursday 3pm. Mandatory for final year students.", facultyName: "Dr. Ramesh Kumar", facultyUid: rameshUid, createdAt: timeAgo(3) },
       { title: "Library Extended Hours During Exam Season", priority: "normal", description: "Library open until 9pm on all weekdays during examination preparation period starting next Monday.", facultyName: "Dr. Ramesh Kumar", facultyUid: rameshUid, createdAt: timeAgo(5) }
    ];
    for (let a of announcements) await db.collection('announcements').add(a);
    console.log("Announcements seeded.");

    // 3. Deadlines
    const deadlines = [
       { title: "Unit 3 React Assignment", subject: "Web Development", dueDate: timeFuture(3).toDate().toISOString().split('T')[0], facultyName: "Dr. Ramesh Kumar", facultyUid: rameshUid, createdAt: timeAgo(0) },
       { title: "ER Diagram Mini Project", subject: "DBMS", dueDate: timeFuture(5).toDate().toISOString().split('T')[0], facultyName: "Dr. Ramesh Kumar", facultyUid: rameshUid, createdAt: timeAgo(1) },
       { title: "Linked List Lab Implementation", subject: "Data Structures", dueDate: timeFuture(1).toDate().toISOString().split('T')[0], facultyName: "Dr. Ramesh Kumar", facultyUid: rameshUid, createdAt: timeAgo(0) },
       { title: "Unit 2 Notes Submission", subject: "Operating Systems", dueDate: timeFuture(10).toDate().toISOString().split('T')[0], facultyName: "Dr. Ramesh Kumar", facultyUid: rameshUid, createdAt: timeAgo(2) },
       { title: "Network Topology Presentation", subject: "Computer Networks", dueDate: timeFuture(7).toDate().toISOString().split('T')[0], facultyName: "Dr. Ramesh Kumar", facultyUid: rameshUid, createdAt: timeAgo(0) }
    ];
    for (let d of deadlines) await db.collection('deadlines').add(d);
    console.log("Deadlines seeded.");

    // 4. Complaints
    const complaints = [
       { category: "Hostel", title: "Hostel Hot Water Not Working", description: "No hot water in block A since 3 days.", studentName: "Ravi Teja", studentUid: raviUid, status: "resolved", staffNote: "Issue has been fixed. Plumber visited on 20th April. Please report if problem persists.", createdAt: timeAgo(4), updatedAt: timeAgo(1) },
       { category: "Canteen", title: "Canteen Food Quality Very Poor This Week", description: "The quality of lunch meals has deteriorated.", studentName: "Ravi Teja", studentUid: raviUid, status: "in-progress", staffNote: "Complaint noted. Canteen supervisor has been informed. Improvement expected from tomorrow.", createdAt: timeAgo(2), updatedAt: timeAgo(0) },
       { category: "Transport", title: "Bus Route 4 Always Late by 30 Minutes", description: "The bus is never on time.", studentName: "Priya Sharma", studentUid: priyaUid, status: "pending", createdAt: timeAgo(1) },
       { category: "Academic", title: "Classroom AC Not Working in Block B Room 204", description: "Air conditioning is blowing warm air.", studentName: "Ravi Teja", studentUid: raviUid, status: "in-progress", staffNote: "Maintenance team assigned. Will be resolved by Friday.", createdAt: timeAgo(3), updatedAt: timeAgo(1) },
       { category: "Hostel", title: "WiFi Very Slow in Hostel Block C", description: "Getting less than 1Mbps speed during evenings.", studentName: "Priya Sharma", studentUid: priyaUid, status: "pending", createdAt: timeAgo(0) },
    ];
    for (let c of complaints) await db.collection('complaints').add(c);
    console.log("Complaints seeded.");

    // 5. Fees for Ravi Teja
    const fees = [
       { studentName: "Ravi Teja", studentUid: raviUid, feeType: "Tuition Fee Semester 2", totalAmount: 45000, paidAmount: 45000, status: "paid", dueDate: timeAgo(60).toDate().toISOString().split('T')[0], receiptNumber: "REC2024001", createdAt: timeAgo(70) },
       { studentName: "Ravi Teja", studentUid: raviUid, feeType: "Hostel Fee Semester 2", totalAmount: 25000, paidAmount: 25000, status: "paid", dueDate: timeAgo(50).toDate().toISOString().split('T')[0], receiptNumber: "REC2024002", createdAt: timeAgo(70) },
       { studentName: "Ravi Teja", studentUid: raviUid, feeType: "Tuition Fee Semester 3", totalAmount: 45000, paidAmount: 0, status: "unpaid", dueDate: timeFuture(30).toDate().toISOString().split('T')[0], createdAt: timeAgo(1) },
       { studentName: "Ravi Teja", studentUid: raviUid, feeType: "Exam Fee", totalAmount: 1500, paidAmount: 750, status: "partial", dueDate: timeFuture(15).toDate().toISOString().split('T')[0], createdAt: timeAgo(5) },
       { studentName: "Ravi Teja", studentUid: raviUid, feeType: "Library Fee Annual", totalAmount: 2000, paidAmount: 2000, status: "paid", dueDate: timeAgo(100).toDate().toISOString().split('T')[0], receiptNumber: "REC2024003", createdAt: timeAgo(110) },
    ];
    for (let f of fees) await db.collection('fees').add(f);
    console.log("Fees seeded.");

    // 6. Timetable
    const classes = [
       { day: "Monday", startTime: "09:00", endTime: "10:00", subject: "Data Structures", room: "Room 101", facultyName: "Dr. Ramesh Kumar" },
       { day: "Monday", startTime: "11:00", endTime: "12:00", subject: "DBMS", room: "Room 203", facultyName: "Prof. Murthy" },
       { day: "Monday", startTime: "14:00", endTime: "16:00", subject: "Web Development Lab", room: "Room 301", facultyName: "Mrs. Kavitha" },
       
       { day: "Tuesday", startTime: "09:00", endTime: "10:00", subject: "Operating Systems", room: "Room 102", facultyName: "Dr. Singh" },
       { day: "Tuesday", startTime: "11:00", endTime: "12:00", subject: "Computer Networks", room: "Room 201", facultyName: "Prof. Reddy" },
       
       { day: "Wednesday", startTime: "09:00", endTime: "10:00", subject: "Data Structures", room: "Room 101", facultyName: "Dr. Ramesh Kumar" },
       { day: "Wednesday", startTime: "11:00", endTime: "12:00", subject: "Web Development", room: "Room 203", facultyName: "Mrs. Kavitha" },
       { day: "Wednesday", startTime: "14:00", endTime: "16:00", subject: "DBMS Lab", room: "Room 302", facultyName: "Prof. Murthy" },
       
       { day: "Thursday", startTime: "09:00", endTime: "10:00", subject: "Computer Networks", room: "Room 201", facultyName: "Prof. Reddy" },
       { day: "Thursday", startTime: "11:00", endTime: "12:00", subject: "Operating Systems", room: "Room 102", facultyName: "Dr. Singh" },
       
       { day: "Friday", startTime: "09:00", endTime: "10:00", subject: "Web Development", room: "Room 203", facultyName: "Mrs. Kavitha" },
       { day: "Friday", startTime: "11:00", endTime: "12:00", subject: "Data Structures", room: "Room 101", facultyName: "Dr. Ramesh Kumar" },
       { day: "Friday", startTime: "14:00", endTime: "15:00", subject: "Mini Project Review", room: "Room 401", facultyName: "Dr. Ramesh Kumar" }
    ];
    for (let c of classes) await db.collection('timetable').add({...c, createdAt: timeAgo(10)});
    console.log("Timetable seeded.");

    // 7. Attendance
    // Note: Creating individual attendance records to match the percentages
    // Data Structures: 38/42 (90%), DBMS: 28/38 (73%), OS: 22/35 (62%), WebDev: 40/42 (95%), CN: 30/40 (75%)
    const createAtt = async (subj, total, present) => {
       for(let i=0; i<total; i++) {
          await db.collection('attendance').add({
             studentUid: raviUid, studentName: "Ravi Teja", subject: subj,
             status: i < present ? "present" : "absent",
             date: timeAgo(total - i).toDate().toISOString().split('T')[0],
             markedBy: "System"
          });
       }
    };
    await createAtt("Data Structures", 42, 38);
    await createAtt("DBMS", 38, 28);
    await createAtt("Operating Systems", 35, 22);
    await createAtt("Web Development", 42, 40);
    await createAtt("Computer Networks", 40, 30);
    console.log("Attendance seeded.");

    // 8. Exam Results
    const results = [
       { studentUid: raviUid, studentName: "Ravi Teja", subject: "Data Structures", examType: "Unit Test 1", marksObtained: 18, totalMarks: 25, grade: "B" },
       { studentUid: raviUid, studentName: "Ravi Teja", subject: "DBMS", examType: "Unit Test 1", marksObtained: 21, totalMarks: 25, grade: "A" },
       { studentUid: raviUid, studentName: "Ravi Teja", subject: "Operating Systems", examType: "Unit Test 1", marksObtained: 14, totalMarks: 25, grade: "C" },
       { studentUid: raviUid, studentName: "Ravi Teja", subject: "Web Development", examType: "Unit Test 1", marksObtained: 23, totalMarks: 25, grade: "A+" },
       { studentUid: raviUid, studentName: "Ravi Teja", subject: "Computer Networks", examType: "Unit Test 1", marksObtained: 17, totalMarks: 25, grade: "B" }
    ];
    for (let r of results) await db.collection('examResults').add({...r, uploadedBy: "System", createdAt: timeAgo(5)});
    console.log("Results seeded.");

    // 9. Transportation
    const transport = [
       { routeNumber: "Route 1", routeName: "Dilsukhnagar to College", driverName: "Ramu", busNumber: "TS09EA1234", fee: 1800, stopsArray: [
          {name: "Dilsukhnagar", time: "07:30"}, {name: "LB Nagar", time: "07:40"}, {name: "Vanasthalipuram", time: "07:50"}, {name: "Nagole", time: "08:00"}, {name: "College", time: "08:30"}
       ], timing: "07:30 AM" },
       { routeNumber: "Route 2", routeName: "Kukatpally to College", driverName: "Suresh", busNumber: "TS09EB5678", fee: 2000, stopsArray: [
          {name: "Kukatpally", time: "07:45"}, {name: "KPHB", time: "07:55"}, {name: "Balanagar", time: "08:10"}, {name: "SR Nagar", time: "08:20"}, {name: "College", time: "08:45"}
       ], timing: "07:45 AM" },
       { routeNumber: "Route 3", routeName: "Uppal to College", driverName: "Krishna", busNumber: "TS09EC9012", fee: 1600, stopsArray: [
          {name: "Uppal", time: "07:15"}, {name: "Habsiguda", time: "07:25"}, {name: "Tarnaka", time: "07:35"}, {name: "Secunderabad", time: "07:50"}, {name: "College", time: "08:20"}
       ], timing: "07:15 AM" }
    ];
    for (let t of transport) await db.collection('transportation').add(t);
    console.log("Transport seeded.");

    // 10. Canteen
    const canteen = [
       { category: "breakfast", itemName: "Idli Sambar", price: 25, isVeg: true, available: true },
       { category: "breakfast", itemName: "Dosa", price: 30, isVeg: true, available: true },
       { category: "breakfast", itemName: "Poha", price: 20, isVeg: true, available: true },
       { category: "breakfast", itemName: "Tea", price: 10, isVeg: true, available: true },
       { category: "lunch", itemName: "Rice Meals", price: 60, isVeg: true, available: true },
       { category: "lunch", itemName: "Chapati 2pcs", price: 25, isVeg: true, available: true },
       { category: "lunch", itemName: "Curd Rice", price: 40, isVeg: true, available: true },
       { category: "snacks", itemName: "Samosa", price: 15, isVeg: true, available: true },
       { category: "snacks", itemName: "Bread Omelette", price: 35, isVeg: false, available: true },
       { category: "snacks", itemName: "Maggi", price: 40, isVeg: true, available: false }, // marked unavailable for demo
       { category: "drinks", itemName: "Cold Coffee", price: 50, isVeg: true, available: true },
       { category: "drinks", itemName: "Lassi", price: 35, isVeg: true, available: true },
       { category: "drinks", itemName: "Fresh Lime", price: 25, isVeg: true, available: true }
    ];
    for (let c of canteen) await db.collection('canteen').add(c);
    console.log("Canteen seeded.");

    // 11. Lost & Found
    const lostfound = [
       { type: "lost", itemName: "Black Dell Laptop Bag", description: "Lost near Library.", dateFound: "2026-04-15", status: "lost", reportedBy: "Ravi Teja", createdAt: timeAgo(9) },
       { type: "found", itemName: "Blue Water Bottle", description: "Blue Water Bottle with name sticker.", dateFound: "2026-04-18", status: "found", reportedBy: "Dr. Ramesh Kumar", createdAt: timeAgo(6) },
       { type: "lost", itemName: "Scientific Calculator Casio FX991", description: "Lost in Room 203.", dateFound: "2026-04-20", status: "claimed", staffNote: "Claimed by Priya Sharma. ID Verified.", reportedBy: "Priya Sharma", createdAt: timeAgo(4), updatedAt: timeAgo(1) }
    ];
    for (let l of lostfound) await db.collection('lostfound').add(l);
    console.log("Lost & Found seeded.");

    console.log("\n✅ ALL DEMO DATA SEEDED SUCCESSFULLY!");
    process.exit(0);

  } catch (err) {
    console.error("Error seeding data:", err);
    process.exit(1);
  }
}

seedHackathonData();
