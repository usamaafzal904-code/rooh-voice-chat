// Run once from a trusted computer after Firebase CLI authentication.
// Example (PowerShell):
//   $env:OWNER_EMAIL="the exact Firebase project owner Gmail"
//   node scripts/set-owner.js
//
// Requires: npm install in /functions and `firebase login`
// This script uses Application Default Credentials. Never ship it in the app.
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

initializeApp();

async function main() {
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Set OWNER_EMAIL to the exact Gmail that must own this app.');
  }
  const user = await getAuth().getUserByEmail(email);
  if (!user.emailVerified) {
    throw new Error('Owner Gmail must be verified in Firebase Authentication first.');
  }
  await getAuth().setCustomUserClaims(user.uid, {
    ...(user.customClaims || {}),
    owner: true,
  });
  console.log(`Owner role assigned to verified account ${email} (UID: ${user.uid}).`);
  console.log('Sign out and sign back in (or force-refresh the ID token) to receive the claim.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
