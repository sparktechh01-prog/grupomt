import { UserRole } from '../enums/user-role.enum';
import { UserStatus } from '../enums/user-status.enum';

/**
 * Safe user representation returned by all public API endpoints.
 * Password and internal account fields are never included.
 */
export class UserResponseDto {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: UserRole | null;
  status: UserStatus;
  phone: string | null;
  functionalArea: string | null;
  avatarUrl: string | null;
  image: string | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;

  constructor(user: Record<string, unknown>) {
    this.id = user['id'] as string;
    this.name = user['name'] as string;
    this.email = user['email'] as string;
    this.emailVerified = (user['emailVerified'] as boolean) ?? false;
    this.role = (user['role'] as UserRole) ?? null;
    this.status = (user['status'] as UserStatus) ?? UserStatus.PENDING;
    this.phone = (user['phone'] as string) ?? null;
    this.functionalArea = (user['functionalArea'] as string) ?? null;
    this.avatarUrl = (user['avatarUrl'] as string) ?? null;
    this.image = (user['image'] as string) ?? null;
    this.lastLoginAt = user['lastLoginAt']
      ? new Date(user['lastLoginAt'] as string)
      : null;
    this.createdAt = new Date(user['createdAt'] as string);
    this.updatedAt = new Date(user['updatedAt'] as string);
  }
}
