import { User, UserRole } from '@/types';
import { RoleManager } from './RoleManager';
import { formatDate } from '@/lib/utils';

interface UserCardProps {
  user: User & { roles: string[] };
  onRoleChange: () => void;
}

export function UserCard({ user, onRoleChange }: UserCardProps) {
  // Convert string roles to UserRole type
  const userRoles = user.roles.filter(
    (role): role is UserRole => role === 'Admin' || role === 'Organizer' || role === 'User'
  );

  return (
    <div className="border rounded-lg p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-4">User Details</h2>

        <div className="space-y-3">
          <div className="flex items-center gap-3 text-lg">
            <span className="text-2xl">📧</span>
            <span>{user.email}</span>
          </div>

          <div className="flex items-center gap-3 text-lg">
            <span className="text-2xl">👤</span>
            <span>{user.username}</span>
          </div>

          {user.createdAt && (
            <div className="flex items-center gap-3 text-lg">
              <span className="text-2xl">📅</span>
              <span>Joined: {formatDate(user.createdAt)}</span>
            </div>
          )}
        </div>
      </div>

      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold mb-4">Roles</h3>
        <RoleManager userId={user.userId} currentRoles={userRoles} onRoleChange={onRoleChange} />
      </div>
    </div>
  );
}
