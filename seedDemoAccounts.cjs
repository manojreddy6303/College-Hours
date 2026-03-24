const admin = require("firebase-admin");

// Ensure serviceAccountKey.json is in the same directory
const serviceAccount = require("./serviceAccountKey.json");

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();
const auth = admin.auth();

const DEMO_USERS = [
  { email: "admin@demo.com", password: "demo1234", role: "admin", name: "System Admin" },
  { email: "faculty@demo.com", password: "demo1234", role: "faculty", name: "Dr. Ramesh Kumar" },
  { email: "student@demo.com", password: "demo1234", role: "student", name: "Ravi Teja" },
  { email: "feestaff@demo.com", password: "demo1234", role: "staff", subRole: "fee_staff", name: "Lakshmi Devi" },
  { email: "complaintstaff@demo.com", password: "demo1234", role: "staff", subRole: "complaint_staff", name: "Suresh Babu" },
  { email: "transport@demo.com", password: "demo1234", role: "staff", subRole: "transportation_staff", name: "Venkat Rao" },
  { email: "canteen@demo.com", password: "demo1234", role: "staff", subRole: "canteen_staff", name: "Anand Kumar" },
  { email: "attendance@demo.com", password: "demo1234", role: "staff", subRole: "attendance_staff", name: "Meena Reddy" },
  { email: "exam@demo.com", password: "demo1234", role: "staff", subRole: "exam_staff", name: "Prasad Sharma" }
];

async function seedDemoAccounts() {
  console.log("Starting to seed demo accounts...");
  let successCount = 0;

  for (const user of DEMO_USERS) {
    try {
      let userRecord;
      try {
        // Check if user already exists
        userRecord = await auth.getUserByEmail(user.email);
        console.log(`User ${user.email} already exists in Auth. Updating Firestore...`);
      } catch (err) {
        if (err.code === "auth/user-not-found") {
          // Create new user in Auth
          userRecord = await auth.createUser({
            email: user.email,
            password: user.password,
            displayName: user.name,
          });
          console.log(`Created Auth user: ${user.email}`);
        } else {
          throw err;
        }
      }

      // Add to Firestore
      const userDoc = {
        uid: userRecord.uid,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: new Date().toISOString()
      };
      
      if (user.subRole) {
        userDoc.subRole = user.subRole;
      }

      await db.collection("users").doc(userRecord.uid).set(userDoc, { merge: true });
      successCount++;
    } catch (error) {
      console.error(`Failed to process ${user.email}:`, error.message);
    }
  }

  console.log(`\n✅ Seeding complete! Successfully processed ${successCount} out of ${DEMO_USERS.length} demo accounts.`);
}

seedDemoAccounts();
