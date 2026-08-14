// Mock auth.config.ts (which imports ESM-only 'better-auth') so Jest can run unit tests.
jest.mock('../auth/auth.config', () => ({
  auth: {
    api: {
      createUser: jest.fn().mockResolvedValue({ user: {} }),
    },
  },
}));
// Also mock the generated Prisma client path (requires prisma:generate).
// Keep the real enums (used by class-validator decorators in DTOs pulled in
// transitively) but stub the heavy PrismaClient class.
jest.mock('../generated/prisma/client', () => ({
  ...jest.requireActual<object>('../generated/prisma/client'),
  PrismaClient: jest.fn(),
}));
// better-auth/crypto ships ESM-only (.mjs) subpath exports Jest can't require() directly.
jest.mock('better-auth/crypto', () => ({
  generateRandomString: jest.fn(() => 'aaaaaaaaaaaa'),
  hashPassword: jest.fn((password: string) =>
    Promise.resolve(`hashed:${password}`),
  ),
  verifyPassword: jest.fn(
    ({ hash, password }: { hash: string; password: string }) =>
      Promise.resolve(hash === `hashed:${password}`),
  ),
}));

import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import type { PrismaService } from '../prisma.service';
import type { MailerService } from '../mailer/mailer.service';
import type { AuditService } from '../audit/audit.service';
import { UserRole } from './enums/user-role.enum';
import { UserStatus } from './enums/user-status.enum';

const mockUser = {
  id: 'user-1',
  name: 'Test User',
  email: 'test@fumilar.co.mz',
  emailVerified: true,
  role: UserRole.PROJECT_MANAGER,
  status: UserStatus.ACTIVE,
  phone: null,
  functionalArea: null,
  avatarUrl: null,
  image: null,
  lastLoginAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockPrisma = {
  user: {
    findUnique: jest.fn().mockResolvedValue(mockUser),
    findMany: jest.fn().mockResolvedValue([mockUser]),
    count: jest.fn().mockResolvedValue(1),
    update: jest.fn().mockResolvedValue(mockUser),
  },
};

const mockMailer = {
  send: jest.fn().mockResolvedValue(undefined),
};

const mockAudit = {
  log: jest.fn().mockResolvedValue(undefined),
  logStateTransition: jest.fn().mockResolvedValue(undefined),
};

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockPrisma.user.findUnique.mockResolvedValue(mockUser);
    service = new UsersService(
      mockPrisma as unknown as PrismaService,
      mockMailer as unknown as MailerService,
      mockAudit as unknown as AuditService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findOne', () => {
    it('retorna UserResponseDto quando utilizador existe', async () => {
      const result = await service.findOne('user-1');
      expect(result.id).toBe('user-1');
      expect(result.email).toBe('test@fumilar.co.mz');
    });

    it('lança NotFoundException quando utilizador não existe', async () => {
      mockPrisma.user.findUnique.mockResolvedValueOnce(null);
      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update — RBAC HR_MANAGER', () => {
    it('lança ForbiddenException se HR tenta alterar role', async () => {
      await expect(
        service.update(
          'user-1',
          { role: UserRole.OPS_MANAGER },
          UserRole.HR_MANAGER,
          'admin-1',
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('lança ForbiddenException se HR tenta alterar status', async () => {
      await expect(
        service.update(
          'user-1',
          { status: UserStatus.SUSPENDED },
          UserRole.HR_MANAGER,
          'admin-1',
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('permite HR alterar name', async () => {
      const result = await service.update(
        'user-1',
        { name: 'Novo Nome' },
        UserRole.HR_MANAGER,
        'admin-1',
      );
      expect(result).toBeDefined();
    });

    it('permite SUPER_ADMIN alterar role', async () => {
      const result = await service.update(
        'user-1',
        { role: UserRole.OPS_MANAGER },
        UserRole.SUPER_ADMIN,
        'admin-1',
      );
      expect(result).toBeDefined();
    });
  });

  // §24.2 regra 3 — role e status são transições de estado; nome/telefone/etc
  // não são.
  describe('update — rasto de auditoria', () => {
    it('regista transição quando role muda', async () => {
      await service.update(
        'user-1',
        { role: UserRole.OPS_MANAGER },
        UserRole.SUPER_ADMIN,
        'admin-1',
      );
      expect(mockAudit.logStateTransition).toHaveBeenCalledWith({
        actorId: 'admin-1',
        entityType: 'User',
        entityId: 'user-1',
        field: 'role',
        from: UserRole.PROJECT_MANAGER, // mockUser.role
        to: UserRole.OPS_MANAGER,
      });
    });

    it('regista transição quando status muda', async () => {
      await service.update(
        'user-1',
        { status: UserStatus.SUSPENDED },
        UserRole.SUPER_ADMIN,
        'admin-1',
      );
      expect(mockAudit.logStateTransition).toHaveBeenCalledWith({
        actorId: 'admin-1',
        entityType: 'User',
        entityId: 'user-1',
        field: 'status',
        from: UserStatus.ACTIVE, // mockUser.status
        to: UserStatus.SUSPENDED,
      });
    });

    it('não regista nada quando só o nome muda', async () => {
      await service.update(
        'user-1',
        { name: 'Novo Nome' },
        UserRole.SUPER_ADMIN,
        'admin-1',
      );
      expect(mockAudit.logStateTransition).not.toHaveBeenCalled();
    });

    it('não regista quando o valor enviado é igual ao actual', async () => {
      await service.update(
        'user-1',
        { role: UserRole.PROJECT_MANAGER }, // igual a mockUser.role
        UserRole.SUPER_ADMIN,
        'admin-1',
      );
      expect(mockAudit.logStateTransition).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('impede suspender a própria conta', async () => {
      await expect(service.remove('user-1', 'user-1')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('impede suspender SUPER_ADMIN', async () => {
      mockPrisma.user.findUnique.mockResolvedValueOnce({
        ...mockUser,
        role: UserRole.SUPER_ADMIN,
      });
      await expect(service.remove('super-1', 'other-user')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('suspende utilizador normal com sucesso', async () => {
      const result = await service.remove('user-1', 'other-id');
      expect(result.message).toContain('suspenso');
    });

    it('regista a transição de estado ACTIVE → SUSPENDED', async () => {
      await service.remove('user-1', 'other-id');
      expect(mockAudit.logStateTransition).toHaveBeenCalledWith({
        actorId: 'other-id',
        entityType: 'User',
        entityId: 'user-1',
        field: 'status',
        from: UserStatus.ACTIVE, // mockUser.status
        to: UserStatus.SUSPENDED,
      });
    });
  });

  describe('create — SUPER_ADMIN não pode criar outro SUPER_ADMIN', () => {
    it('lança ForbiddenException ao tentar criar SUPER_ADMIN', async () => {
      await expect(
        service.create(
          { name: 'A', email: 'a@b.com', role: UserRole.SUPER_ADMIN },
          {},
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
