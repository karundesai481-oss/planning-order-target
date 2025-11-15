
import React from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebaseService';
import { COMPANY_LOGO_URL, COMPANY_NAME } from '../constants';
import type { UserProfile } from '../types';

interface HeaderProps {
    userProfile: UserProfile;
    onMenuClick: () => void;
}

const Header: React.FC<HeaderProps> = ({ userProfile, onMenuClick }) => {
    const handleLogout = async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    return (
        <header className="bg-white shadow-md sticky top-0 z-30">
            <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-between items-center">
                <div className="flex items-center">
                    <button onClick={onMenuClick} className="md:hidden mr-3 text-gray-500 hover:text-gray-700">
                        <svg className="h-6 w-6" stroke="currentColor" fill="none" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                    </button>
                    <img className="h-10 w-auto rounded-lg" src={COMPANY_LOGO_URL} alt={COMPANY_NAME} onError={(e) => (e.currentTarget.src = `https://placehold.co/40x40/10a5e8/ffffff?text=G`)} />
                    <h1 className="ml-3 text-xl font-bold text-secondary hidden sm:block">{COMPANY_NAME}</h1>
                </div>
                <div className="text-right">
                    <p className="text-sm font-medium text-secondary">
                        {userProfile.fullName} (<span className="text-primary">{userProfile.role}</span>)
                    </p>
                    <p className="text-xs text-gray-500">{userProfile.branch} | User ID: {userProfile.uid.substring(0, 8)}...</p>
                    <button onClick={handleLogout} className="mt-1 text-xs text-red-500 hover:text-red-700 transition">
                        Sign Out
                    </button>
                </div>
            </div>
        </header>
    );
};

export default Header;
