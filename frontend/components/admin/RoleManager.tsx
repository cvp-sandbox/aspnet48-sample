'use client';

import { useState } from 'react';
import { UserRole } from '@/types';
import { useRoleManagement } from '@/hooks/useAdmin';

interface RoleManagerProps {
  userId: string;
  currentRoles: UserRole[];
  onRoleChange: () => void;
}

const ALL_ROLES: UserRole[] = ['Admin', 'Organizer', 'User'];

function getRoleBadgeColor(role: UserRole): string {
  switch (role) {
    case 'Admin':
      return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
    case 'Organizer':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
    case 'User':
      return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
  }
}

export function RoleManager({ userId, currentRoles, onRoleChange }: RoleManagerProps) {
  const { addRole, removeRole, loading } = useRoleManagement(userId);
  const [selectedRole, setSelectedRole] = useState<UserRole | ''>('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const availableRoles = ALL_ROLES.filter((role) => !currentRoles.includes(role));

  const handleAddRole = async () => {
    if (!selectedRole) return;

    setMessage(null);
    const success = await addRole(selectedRole);

    if (success) {
      setMessage({ type: 'success', text: `${selectedRole} role added successfully` });
      setSelectedRole('');
      onRoleChange();
      setTimeout(() => setMessage(null), 3000);
    } else {
      setMessage({ type: 'error', text: `Failed to add ${selectedRole} role` });
    }
  };

  const handleRemoveRole = async (role: UserRole) => {
    if (role === 'Admin') {
      const adminCount = currentRoles.filter((r) => r === 'Admin').length;
      if (adminCount <= 1) {
        const otherAdmins = confirm(
          'Warning: This might be the last administrator. Are you sure you want to remove this role?'
        );
        if (!otherAdmins) return;
      } else {
        const confirmRemove = confirm(
          'Warning: Removing Admin role will revoke administrative privileges. Continue?'
        );
        if (!confirmRemove) return;
      }
    }

    setMessage(null);
    const success = await removeRole(role);

    if (success) {
      setMessage({ type: 'success', text: `${role} role removed successfully` });
      onRoleChange();
      setTimeout(() => setMessage(null), 3000);
    } else {
      setMessage({ type: 'error', text: `Failed to remove ${role} role` });
    }
  };

  return (
    <div className="space-y-4">
      {message && (
        <div
          className={`text-sm p-3 rounded-md ${
            message.type === 'success'
              ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400'
              : 'bg-destructive/10 text-destructive'
          }`}
        >
          {message.text}
        </div>
      )}

      <div>
        <h3 className="text-sm font-medium mb-2">Current Roles</h3>
        <div className="flex flex-wrap gap-2">
          {currentRoles.length === 0 ? (
            <span className="text-sm text-muted-foreground">No roles assigned</span>
          ) : (
            currentRoles.map((role) => (
              <div
                key={role}
                className={`flex items-center gap-2 px-3 py-1 rounded text-sm font-medium ${getRoleBadgeColor(
                  role
                )}`}
              >
                <span>{role}</span>
                <button
                  onClick={() => handleRemoveRole(role)}
                  disabled={loading}
                  className="hover:opacity-70 disabled:opacity-50"
                  title={`Remove ${role} role`}
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {availableRoles.length > 0 && (
        <div>
          <h3 className="text-sm font-medium mb-2">Add Role</h3>
          <div className="flex gap-2">
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as UserRole)}
              disabled={loading}
              className="px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            >
              <option value="">Select role...</option>
              {availableRoles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
            <button
              onClick={handleAddRole}
              disabled={!selectedRole || loading}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
