import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// Paste the values from Firebase console > Project settings > Your apps > Web app.
const firebaseConfig = {
  apiKey: "AIzaSyAHdxk7h__Bzz7pBmlY8FjLFKYMF7YwuEA",
  authDomain: "dlcf-admin.firebaseapp.com",
  projectId: "dlcf-admin",
  appId: "1:186533045524:web:c3de4fcb5c56850c220e01"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

