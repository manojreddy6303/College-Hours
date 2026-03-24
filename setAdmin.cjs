const admin = require("firebase-admin");

// Since you placed the file in the same directory, we use "./serviceAccountKey.json"
const serviceAccount = require("./serviceAccountKey.json");

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

console.log("✅ Firebase Admin Initialized successfully!");

// ==========================================
// EXAMPLE USAGE: Granting someone an Admin role
// ==========================================

async function makeAdminByEmail(email) {
  try {
    // 1. Get the user by their email
    const user = await admin.auth().getUserByEmail(email);
    
    // 2. Set the custom claim 'role' to 'admin'
    await admin.auth().setCustomUserClaims(user.uid, { role: 'admin' });
    
    // 3. Update the Firestore 'users' collection with the admin role
    await admin.firestore().collection('users').doc(user.uid).update({
      role: 'admin'
    });
    
    console.log(`🎉 Success! ${email} has been granted the 'admin' role.`);
  } catch (error) {
    console.error("❌ Error setting admin role:", error);
  }
}

// Uncomment the line below and replace with your actual email to test it:
// makeAdminByEmail('your-email@example.com');
