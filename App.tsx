
import React, { useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { onSnapshot, QuerySnapshot, DocumentData, getDoc } from 'firebase/firestore';

import { auth, getPlanCollectionRef, getUserProfileDocRef } from './services/firebaseService';
import type { UserProfile, Plan } from './types';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import NewPlan from './pages/NewPlan';
import Actual from './pages/Actual';
import Report from './pages/Report';
import Teams from './pages/Teams';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import LoadingSpinner from './components/LoadingSpinner';

export type Page = 'Dashboard' | 'NewPlan' | 'Actual' | 'Report' | 'Teams';

const App: React.FC = () => {
    const [page, setPage] = useState<Page>('Dashboard');
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [plans, setPlans] = useState<Plan[]>([]);
    const [loading, setLoading] = useState(true);
    const [authReady, setAuthReady] = useState(false);
    const [isSidebarOpen, setSidebarOpen] = useState(false);

    const fetchUserProfile = useCallback(async (uid: string) => {
        try {
            const docRef = getUserProfileDocRef(uid);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                setUserProfile(docSnap.data() as UserProfile);
            } else {
                setUserProfile(null);
            }
        } catch (error) {
            console.error("Error fetching user profile:", error);
            setUserProfile(null);
        }
    }, []);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            setCurrentUser(user);
            if (user) {
                await fetchUserProfile(user.uid);
            } else {
                setUserProfile(null);
            }
            setAuthReady(true);
            setLoading(false);
        });
        return () => unsubscribe();
    }, [fetchUserProfile]);

    useEffect(() => {
        if (!userProfile) {
            setPlans([]);
            return;
        }

        const planCollectionRef = getPlanCollectionRef();
        const unsubscribe = onSnapshot(planCollectionRef, (snapshot: QuerySnapshot<DocumentData>) => {
            const fetchedPlans: Plan[] = [];
            snapshot.forEach(doc => {
                const data = doc.data();
                try {
                    fetchedPlans.push({
                        id: doc.id,
                        ...data,
                        customers: typeof data.customers === 'string' ? JSON.parse(data.customers) : data.customers || [],
                        unitTargets: typeof data.unitTargets === 'string' ? JSON.parse(data.unitTargets) : data.unitTargets || [],
                        unitActuals: typeof data.unitActuals === 'string' ? JSON.parse(data.unitActuals) : data.unitActuals || [],
                    } as Plan);
                } catch(e) {
                    console.error("Failed to parse plan data:", e, data);
                }
            });
            setPlans(fetchedPlans.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0)));
        }, (error) => {
            console.error("Error fetching plans:", error);
        });

        return () => unsubscribe();
    }, [userProfile]);

    const renderPageContent = () => {
        switch (page) {
            case 'Dashboard':
                return <Dashboard userProfile={userProfile} plans={plans} />;
            case 'NewPlan':
                return <NewPlan userProfile={userProfile} setPage={setPage} />;
            case 'Actual':
                return <Actual userProfile={userProfile} plans={plans} />;
            case 'Report':
                return <Report userProfile={userProfile} plans={plans} />;
            case 'Teams':
                return <Teams userProfile={userProfile} />;
            default:
                return <Dashboard userProfile={userProfile} plans={plans} />;
        }
    };
    
    if (loading || !authReady) {
        return <LoadingSpinner fullScreen={true} />;
    }

    if (!currentUser || !userProfile) {
        return <Auth />;
    }

    return (
        <div className="min-h-screen bg-bg-light">
            <Header userProfile={userProfile} onMenuClick={() => setSidebarOpen(!isSidebarOpen)} />
            <div className="flex">
                <Sidebar currentPage={page} setPage={setPage} userProfile={userProfile} isOpen={isSidebarOpen} setIsOpen={setSidebarOpen} />
                <main className="flex-1 p-4 sm:p-6 lg:p-8 transition-all duration-300">
                    {renderPageContent()}
                </main>
            </div>
        </div>
    );
};

export default App;
