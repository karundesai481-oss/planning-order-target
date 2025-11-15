
import React from 'react';
import type { Page } from '../App';
import { COMPANY_LOGO_URL, COMPANY_NAME } from '../constants';
import type { UserProfile } from '../types';

interface SidebarProps {
    currentPage: Page;
    setPage: (page: Page) => void;
    userProfile: UserProfile;
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentPage, setPage, userProfile, isOpen, setIsOpen }) => {
    
    const NavButton = ({ page, label }: { page: Page, label: string }) => (
        <button
            onClick={() => {
                setPage(page);
                setIsOpen(false);
            }}
            className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${currentPage === page ? 'bg-primary/10 text-primary' : 'text-gray-600 hover:bg-gray-100'}`}
        >
            {label}
        </button>
    );

    const sidebarContent = (
        <div className="p-4 space-y-4">
            <div className="flex items-center gap-3">
                <img src={COMPANY_LOGO_URL} className="h-10 w-10 rounded" alt="Company Logo" onError={(e) => (e.currentTarget.src = `https://placehold.co/40x40/10a5e8/ffffff?text=G`)} />
                <div>
                    <div className="text-sm font-semibold text-secondary">{COMPANY_NAME}</div>
                    <div className="text-xs text-gray-500">{userProfile.fullName}</div>
                </div>
            </div>

            <nav className="mt-4 space-y-1">
                <NavButton page="Dashboard" label="Dashboard" />
                <NavButton page="NewPlan" label="Create Plan" />
                <NavButton page="Actual" label="Pending (Actual)" />
                <NavButton page="Report" label="Dataset / Report" />
                {userProfile.role === 'Master' && (
                    <NavButton page="Teams" label="Teams" />
                )}
            </nav>

            <div className="absolute bottom-4 left-4 right-4 text-xs text-gray-500">
                <p className="font-semibold text-sm">Ginza Industries Ltd.</p>
                <p className="mt-1">Quality textile components.</p>
            </div>
        </div>
    );

    return (
        <>
            {/* Mobile Sidebar */}
            <div className={`fixed inset-0 z-40 md:hidden transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                <div className="absolute inset-0 bg-black/50" onClick={() => setIsOpen(false)}></div>
                <div className={`relative flex flex-col w-64 h-full bg-white border-r border-gray-100 transform ${isOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300 ease-in-out`}>
                   {sidebarContent}
                </div>
            </div>
            
            {/* Desktop Sidebar */}
            <aside className="hidden md:block w-64 bg-white border-r border-gray-100 min-h-[calc(100vh-65px)] sticky top-[65px]">
                {sidebarContent}
            </aside>
        </>
    );
};

export default Sidebar;
