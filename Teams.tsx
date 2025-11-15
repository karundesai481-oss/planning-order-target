import React, { useState, useEffect } from 'react';
import type { UserProfile } from '../types';
import { getAllUserProfiles, deleteUserProfile } from '../services/firebaseService';
import LoadingSpinner from '../components/LoadingSpinner';

interface TeamsProps {
    userProfile: UserProfile | null;
}

const Teams: React.FC<TeamsProps> = ({ userProfile }) => {
    const [users, setUsers] = useState<(UserProfile & { id?: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [filterRole, setFilterRole] = useState<string>('');
    const [filterBranch, setFilterBranch] = useState<string>('');

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const profiles = await getAllUserProfiles();
                setUsers(profiles);
            } catch (error) {
                console.error("Error fetching users:", error);
                alert('Failed to load team members. Please try again.');
            } finally {
                setLoading(false);
            }
        };

        if (userProfile?.role === 'Master') {
            fetchUsers();
        } else {
            setLoading(false);
        }
    }, [userProfile]);

    const handleDeleteUser = async (userId: string, userName: string) => {
        if (!window.confirm(`Are you sure you want to delete ${userName}? They will no longer be able to login, but their data will remain in the system.`)) {
            return;
        }

        setDeleting(userId);
        try {
            await deleteUserProfile(userId);
            setUsers(prev => prev.filter(u => u.id !== userId));
            alert(`${userName} has been removed from the team.`);
        } catch (error) {
            console.error("Error deleting user:", error);
            alert('Failed to delete team member. Please try again.');
        } finally {
            setDeleting(null);
        }
    };

    const filteredUsers = React.useMemo(() => {
        return users.filter(u => {
            if (filterRole && u.role !== filterRole) return false;
            if (filterBranch && u.branch !== filterBranch) return false;
            return true;
        });
    }, [users, filterRole, filterBranch]);

    // Only allow Master to view this page
    if (userProfile?.role !== 'Master') {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-gray-900 mb-4">Access Denied</h1>
                    <p className="text-gray-600">Only Master users can access the Teams management page.</p>
                </div>
            </div>
        );
    }

    if (loading) {
        return <LoadingSpinner fullScreen={true} />;
    }

    const roles = Array.from(new Set(users.map(u => u.role)));
    const branches = Array.from(new Set(users.map(u => u.branch)));

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-4">
                <h1 className="text-3xl font-bold text-gray-800">Team Management ({filteredUsers.length})</h1>
                <div className="flex gap-3 items-center flex-wrap">
                    {/* Role Filter */}
                    <div className="bg-white p-3 rounded-lg shadow-sm border">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Role</label>
                        <select
                            value={filterRole}
                            onChange={(e) => setFilterRole(e.target.value)}
                            className="w-48 px-2 py-1 border border-gray-300 rounded-md text-sm"
                        >
                            <option value="">All Roles</option>
                            {roles.map(role => (
                                <option key={role} value={role}>{role}</option>
                            ))}
                        </select>
                    </div>

                    {/* Branch Filter */}
                    <div className="bg-white p-3 rounded-lg shadow-sm border">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Branch</label>
                        <select
                            value={filterBranch}
                            onChange={(e) => setFilterBranch(e.target.value)}
                            className="w-48 px-2 py-1 border border-gray-300 rounded-md text-sm"
                        >
                            <option value="">All Branches</option>
                            {branches.map(branch => (
                                <option key={branch} value={branch}>{branch}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            <div className="overflow-x-auto bg-white rounded-xl shadow-2xl">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Branch / Location</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User ID</th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {filteredUsers.length > 0 ? filteredUsers.map(user => (
                            <tr key={user.id} className="hover:bg-gray-50">
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-secondary">
                                    {user.fullName}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                    {user.email}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                    <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                                        {user.role}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                    {user.branch}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {user.id?.substring(0, 8)}...
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                                    {user.id !== userProfile?.uid ? (
                                        <button
                                            onClick={() => handleDeleteUser(user.id!, user.fullName)}
                                            disabled={deleting === user.id}
                                            className="text-red-600 hover:text-red-800 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {deleting === user.id ? 'Deleting...' : 'Delete'}
                                        </button>
                                    ) : (
                                        <span className="text-gray-400 text-xs">(You)</span>
                                    )}
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={6} className="text-center py-8 text-gray-500">
                                    No team members found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                    <strong>Note:</strong> When you delete a team member, they will no longer be able to login to the application. However, their existing plans and data will remain in the system for historical records.
                </p>
            </div>
        </div>
    );
};

export default Teams;
