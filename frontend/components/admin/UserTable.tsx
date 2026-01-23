import Link from 'next/link';
import { User, UserRole } from '@/types';

interface UserTableProps {
  users: User[];
  loading?: boolean;
}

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

export function UserTable({ users, loading }: UserTableProps) {
  if (loading) {
    return (
      <div className="border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium">Email</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Username</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Roles</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i} className="border-t animate-pulse">
                <td className="px-4 py-3">
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                </td>
                <td className="px-4 py-3">
                  <div className="h-4 bg-muted rounded w-1/2"></div>
                </td>
                <td className="px-4 py-3">
                  <div className="h-6 bg-muted rounded w-20"></div>
                </td>
                <td className="px-4 py-3">
                  <div className="h-8 bg-muted rounded w-20"></div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (!users || users.length === 0) {
    return (
      <div className="border rounded-lg p-8 text-center text-muted-foreground">
        No users found
      </div>
    );
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium">Email</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Username</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Roles</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.userId} className="border-t hover:bg-muted/50">
                <td className="px-4 py-3 text-sm">{user.email}</td>
                <td className="px-4 py-3 text-sm">{user.username}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {(user.roles || []).map((role) => (
                      <span
                        key={role}
                        className={`px-2 py-1 rounded text-xs font-medium ${getRoleBadgeColor(role)}`}
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/users/${user.userId}`}
                    className="px-3 py-1 text-sm border rounded-md hover:bg-accent"
                  >
                    Manage
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
