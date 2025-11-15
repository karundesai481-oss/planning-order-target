
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, collection, doc, deleteDoc, getDocs, query } from 'firebase/firestore';

// Your web app's Firebase configuration
// 🚨 IMPORTANT: Replace with your actual Firebase config values
const firebaseConfig = {
    apiKey: "AIzaSyCgkd0TylEP3JJmvl5x5lC6qNH3Ce0t_us", // Replace with your actual apiKey
    authDomain: "order-target-planning.firebaseapp.com",
    projectId: "order-target-planning",
    storageBucket: "order-target-planning.appspot.com",
    messagingSenderId: "524933553639",
    appId: "1:524933553639:web:55c3d46598cdb9f3d0f142"
};

const appId = 'order-target-planning';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Firestore collection references
export const getPlanCollectionRef = () => collection(db, `artifacts/${appId}/public/data/plans`);
export const getUserProfileDocRef = (uid: string) => doc(db, `artifacts/${appId}/users/${uid}/userProfiles/${uid}`);
export const getUserProfilesCollectionRef = () => collection(db, `artifacts/${appId}/users`);

// Delete plan by ID
export const deletePlan = async (planId: string) => {
    try {
        const planRef = doc(db, `artifacts/${appId}/public/data/plans`, planId);
        await deleteDoc(planRef);
    } catch (error) {
        console.error("Error deleting plan:", error);
        throw error;
    }
};

// Get all user profiles
export const getAllUserProfiles = async () => {
    try {
        const usersCollectionRef = collection(db, `artifacts/${appId}/users`);
        const userDocs = await getDocs(usersCollectionRef);
        const profiles: any[] = [];
        
        for (const userDoc of userDocs.docs) {
            const uid = userDoc.id;
            const userProfileRef = doc(db, `artifacts/${appId}/users/${uid}/userProfiles/${uid}`);
            const profileSnap = await getDocs(collection(db, `artifacts/${appId}/users/${uid}/userProfiles`));
            profileSnap.forEach(doc => {
                profiles.push({ id: uid, ...doc.data() });
            });
        }
        
        return profiles;
    } catch (error) {
        console.error("Error fetching user profiles:", error);
        throw error;
    }
};

// Delete user profile (keeps their plans intact)
export const deleteUserProfile = async (uid: string) => {
    try {
        const userProfileRef = doc(db, `artifacts/${appId}/users/${uid}/userProfiles/${uid}`);
        await deleteDoc(userProfileRef);
    } catch (error) {
        console.error("Error deleting user profile:", error);
        throw error;
    }
};

