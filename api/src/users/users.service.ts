import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { hashPassword, verifyPassword } from 'better-auth/crypto';
import type { IncomingHttpHeaders } from 'http';
import { auth } from '../auth/auth.config';
import { PrismaService } from '../prisma.service';
import { MailerService } from '../mailer/mailer.service';
import {
  generateTemporaryPassword,
  incomingToWebHeaders,
} from '../common/generate-temporary-password';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UserRole } from './enums/user-role.enum';
import { UserStatus } from './enums/user-status.enum';

/** Prisma select mask that never returns sensitive account data. */
const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  emailVerified: true,
  role: true,
  status: true,
  phone: true,
  functionalArea: true,
  avatarUrl: true,
  image: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  // Deliberately omit: accounts, sessions, banned, banReason, banExpires
} as const;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: MailerService,
  ) {}

  private sendWelcomeEmail(user: {
    name: string;
    email: string;
    role: string;
  }): void {
    void this.mailer
      .send('welcome', user.email, {
        name: user.name,
        email: user.email,
        role: user.role,
        loginUrl: `${process.env.WEB_ORIGIN}/login`,
      })
      .catch(() => undefined);
  }

  private sendInitialPasswordEmail(user: {
    name: string;
    email: string;
    temporaryPassword: string;
  }): void {
    void this.mailer
      .send('initial-password', user.email, {
        name: user.name,
        email: user.email,
        temporaryPassword: user.temporaryPassword,
        loginUrl: `${process.env.WEB_ORIGIN}/login`,
      })
      .catch(() => undefined);
  }

  // ──────────────────────────────────────────────────────────────────────────
  // CREATE — SUPER_ADMIN only
  // ──────────────────────────────────────────────────────────────────────────

  async create(
    dto: CreateUserDto,
    reqHeaders: IncomingHttpHeaders,
    callerRole?: UserRole,
  ): Promise<UserResponseDto> {
    if (
      callerRole === UserRole.HR_MANAGER &&
      dto.role === UserRole.SUPER_ADMIN
    ) {
      throw new ForbiddenException(
        'RH não pode criar utilizadores SUPER_ADMIN.',
      );
    }
    // Prevent creating a second SUPER_ADMIN through the API.
    // The only SUPER_ADMIN is created via `pnpm db:seed`.
    if (dto.role === UserRole.SUPER_ADMIN) {
      throw new ForbiddenException(
        'Não é possível criar utilizadores com role SUPER_ADMIN via API.',
      );
    }

    if (callerRole === UserRole.HR_MANAGER) {
      return this.createUserViaPrisma(dto);
    }

    const prismaCheck = this.prisma as any;
    const existing = await prismaCheck.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Já existe um utilizador com este email.');
    }

    const headers = incomingToWebHeaders(reqHeaders);
    const temporaryPassword = generateTemporaryPassword();

    let createdUser: Record<string, unknown>;
    try {
      const result = await auth.api.createUser({
        body: {
          email: dto.email,
          name: dto.name,
          password: temporaryPassword,
          role: dto.role,
          data: {
            status: dto.status ?? UserStatus.PENDING,
            phone: dto.phone ?? null,
            functionalArea: dto.functionalArea ?? null,
            avatarUrl: dto.avatarUrl ?? null,
            mustChangePassword: true,
          },
        },
        headers,
      });
      createdUser = result.user as unknown as Record<string, unknown>;
    } catch (err: unknown) {
      const e = err as {
        status?: number;
        code?: string;
        message?: string;
        body?: { message?: string };
      };
      // Better Auth throws a structured APIError on duplicate email; a raw
      // Prisma unique-constraint violation (P2002) means the same thing if it
      // somehow slips past the findUnique check above (race condition).
      if (
        e?.status === 409 ||
        e?.code === 'P2002' ||
        e?.body?.message?.toLowerCase().includes('already exists')
      ) {
        throw new ConflictException('Já existe um utilizador com este email.');
      }
      // Never leak raw driver/ORM error internals to the client.
      throw new BadRequestException(
        'Erro ao criar utilizador. Tente novamente.',
      );
    }

    this.sendWelcomeEmail({
      name: createdUser.name as string,
      email: createdUser.email as string,
      role: createdUser.role as string,
    });
    this.sendInitialPasswordEmail({
      name: createdUser.name as string,
      email: createdUser.email as string,
      temporaryPassword,
    });

    return new UserResponseDto(createdUser);
  }

  private async createUserViaPrisma(
    dto: CreateUserDto,
  ): Promise<UserResponseDto> {
    const prisma = this.prisma as any;
    const existing = await prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Já existe um utilizador com este email.');
    }

    const temporaryPassword = generateTemporaryPassword();
    const hashed = await hashPassword(temporaryPassword);
    let user: Record<string, unknown>;
    try {
      user = await prisma.$transaction(async (tx: any) => {
        const created = await tx.user.create({
          data: {
            name: dto.name,
            email: dto.email,
            emailVerified: false,
            role: dto.role,
            status: dto.status ?? UserStatus.PENDING,
            phone: dto.phone ?? null,
            functionalArea: dto.functionalArea ?? null,
            avatarUrl: dto.avatarUrl ?? null,
            mustChangePassword: true,
          },
          select: USER_SELECT,
        });
        await tx.account.create({
          data: {
            userId: created.id,
            accountId: dto.email,
            providerId: 'credential',
            password: hashed,
          },
        });
        return created;
      });
    } catch (err: unknown) {
      const e = err as { code?: string };
      if (e?.code === 'P2002') {
        throw new ConflictException('Já existe um utilizador com este email.');
      }
      throw new BadRequestException(
        'Erro ao criar utilizador. Tente novamente.',
      );
    }

    this.sendInitialPasswordEmail({
      name: user.name as string,
      email: user.email as string,
      temporaryPassword,
    });
    this.sendWelcomeEmail({
      name: user.name as string,
      email: user.email as string,
      role: user.role as string,
    });

    return new UserResponseDto(user);
  }

  // ──────────────────────────────────────────────────────────────────────────
  // READ
  // ──────────────────────────────────────────────────────────────────────────

  async findAll(query: ListUsersQueryDto): Promise<{
    data: UserResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (query.role) where['role'] = query.role;
    if (query.status) where['status'] = query.status;
    if (query.search) {
      where['OR'] = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    // PrismaService extends PrismaClient, so `.user` is available after `pnpm prisma:generate`.
    const prisma = this.prisma as any;
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: USER_SELECT,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      data: (users as Record<string, unknown>[]).map(
        (u) => new UserResponseDto(u),
      ),
      total,
      page,
      limit,
    };
  }

  async findOne(id: string): Promise<UserResponseDto> {
    const prisma = this.prisma as any;
    const user = await prisma.user.findUnique({
      where: { id },
      select: USER_SELECT,
    });
    if (!user) throw new NotFoundException(`Utilizador ${id} não encontrado.`);
    return new UserResponseDto(user as Record<string, unknown>);
  }

  async findMe(userId: string): Promise<UserResponseDto> {
    return this.findOne(userId);
  }

  // ──────────────────────────────────────────────────────────────────────────
  // UPDATE
  // ──────────────────────────────────────────────────────────────────────────

  async update(
    id: string,
    dto: UpdateUserDto,
    callerRole: UserRole,
  ): Promise<UserResponseDto> {
    const existing = await this.findOne(id);

    if (callerRole === UserRole.HR_MANAGER) {
      if (existing.role === UserRole.SUPER_ADMIN) {
        throw new ForbiddenException('RH não pode alterar contas SUPER_ADMIN.');
      }
      if (dto.role !== undefined) {
        throw new ForbiddenException(
          'RH não pode alterar o role de utilizadores.',
        );
      }
      if (dto.status !== undefined) {
        throw new ForbiddenException(
          'RH não pode alterar o estado de utilizadores.',
        );
      }
    }

    const prisma = this.prisma as any;
    const data: Record<string, unknown> = {};
    if (dto.name !== undefined) data['name'] = dto.name;
    if (dto.role !== undefined) data['role'] = dto.role;
    if (dto.status !== undefined) data['status'] = dto.status;
    if (dto.phone !== undefined) data['phone'] = dto.phone;
    if (dto.functionalArea !== undefined)
      data['functionalArea'] = dto.functionalArea;
    if (dto.avatarUrl !== undefined) data['avatarUrl'] = dto.avatarUrl;

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: USER_SELECT,
    });
    return new UserResponseDto(updated as Record<string, unknown>);
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<UserResponseDto> {
    const prisma = this.prisma as any;
    const data: Record<string, unknown> = {};
    if (dto.name !== undefined) data['name'] = dto.name;
    if (dto.phone !== undefined) data['phone'] = dto.phone;
    if (dto.functionalArea !== undefined)
      data['functionalArea'] = dto.functionalArea;
    if (dto.avatarUrl !== undefined) data['avatarUrl'] = dto.avatarUrl;

    const updated = await prisma.user.update({
      where: { id: userId },
      data,
      select: USER_SELECT,
    });
    return new UserResponseDto(updated as Record<string, unknown>);
  }

  // ──────────────────────────────────────────────────────────────────────────
  // RESET PASSWORD — SUPER_ADMIN / HR_MANAGER only
  // Generates a temporary password, emails it to the user, and forces them
  // to choose a new one on their next login (see changeMyPassword below).
  // ──────────────────────────────────────────────────────────────────────────

  async resetPassword(id: string): Promise<{ message: string }> {
    const user = await this.findOne(id);

    const prisma = this.prisma as any;
    const account = await prisma.account.findFirst({
      where: { userId: id, providerId: 'credential' },
    });

    if (!account) {
      throw new NotFoundException(
        'Conta de credenciais não encontrada para este utilizador.',
      );
    }

    await this.issueTemporaryPassword(id, user.email, user.name);

    return {
      message:
        'Uma palavra-passe temporária foi enviada para o email do utilizador.',
    };
  }

  /**
   * Generates a new temporary password for the user, forces mustChangePassword,
   * and emails the temporary password. Shared by the admin-triggered
   * resetPassword() above and the public, self-service forgotPassword() below.
   */
  private async issueTemporaryPassword(
    userId: string,
    email: string,
    name: string,
  ): Promise<void> {
    const prisma = this.prisma as any;
    const account = await prisma.account.findFirst({
      where: { userId, providerId: 'credential' },
    });
    if (!account) return;

    const temporaryPassword = generateTemporaryPassword();
    const hashed = await hashPassword(temporaryPassword);

    await prisma.$transaction([
      prisma.account.update({
        where: { id: account.id },
        data: { password: hashed },
      }),
      prisma.user.update({
        where: { id: userId },
        data: { mustChangePassword: true },
      }),
    ]);

    void this.mailer
      .send('password-reset', email, {
        name,
        email,
        temporaryPassword,
        loginUrl: `${process.env.WEB_ORIGIN}/login`,
      })
      .catch(() => undefined);
  }

  /**
   * Public, self-service password reset. Never reveals whether the email
   * exists — always resolves with the same generic message.
   */
  async forgotPassword(email: string): Promise<{ message: string }> {
    const GENERIC_MESSAGE =
      'Se o email existir na nossa plataforma, receberá uma palavra-passe temporária em breve.';

    try {
      const user = await this.prisma.user.findUnique({ where: { email } });
      if (!user || user.status === UserStatus.SUSPENDED) {
        return { message: GENERIC_MESSAGE };
      }
      await this.issueTemporaryPassword(user.id, user.email, user.name);
    } catch {
      // Never leak internal errors through this public endpoint.
    }

    return { message: GENERIC_MESSAGE };
  }

  // ──────────────────────────────────────────────────────────────────────────
  // CHANGE MY PASSWORD — any authenticated user, used to replace a temporary
  // password issued via resetPassword above.
  // ──────────────────────────────────────────────────────────────────────────

  async changeMyPassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    const prisma = this.prisma as any;
    const account = await prisma.account.findFirst({
      where: { userId, providerId: 'credential' },
    });

    if (!account?.password) {
      throw new NotFoundException('Conta de credenciais não encontrada.');
    }

    const valid = await verifyPassword({
      hash: account.password,
      password: currentPassword,
    });
    if (!valid) {
      throw new BadRequestException('Palavra-passe actual incorrecta.');
    }

    const hashed = await hashPassword(newPassword);
    await prisma.$transaction([
      prisma.account.update({
        where: { id: account.id },
        data: { password: hashed },
      }),
      prisma.user.update({
        where: { id: userId },
        data: { mustChangePassword: false, status: UserStatus.ACTIVE },
      }),
    ]);

    return { message: 'Palavra-passe actualizada com sucesso.' };
  }

  // ──────────────────────────────────────────────────────────────────────────
  // PERMISSIONS
  // ──────────────────────────────────────────────────────────────────────────

  async getPermissions(userId: string) {
    const prisma = this.prisma as any;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user)
      throw new NotFoundException(`Utilizador '${userId}' não encontrado.`);
    return prisma.userPermission.findMany({
      where: { userId },
      orderBy: { section: 'asc' },
    });
  }

  async setPermissions(
    userId: string,
    permissions: { section: string; level: string }[],
  ) {
    const prisma = this.prisma as any;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user)
      throw new NotFoundException(`Utilizador '${userId}' não encontrado.`);

    await prisma.$transaction(async (tx: any) => {
      await tx.userPermission.deleteMany({ where: { userId } });
      if (permissions.length > 0) {
        await tx.userPermission.createMany({
          data: permissions.map((p) => ({
            userId,
            section: p.section,
            level: p.level,
          })),
        });
      }
    });

    return prisma.userPermission.findMany({
      where: { userId },
      orderBy: { section: 'asc' },
    });
  }

  // ──────────────────────────────────────────────────────────────────────────
  // DELETE — soft delete (SUSPENDED)
  // ──────────────────────────────────────────────────────────────────────────

  async remove(id: string, callerId: string): Promise<{ message: string }> {
    if (id === callerId) {
      throw new ForbiddenException('Não pode suspender a sua própria conta.');
    }
    const user = await this.findOne(id); // throws 404 if not found

    if (user.role === UserRole.SUPER_ADMIN) {
      throw new ForbiddenException(
        'A conta SUPER_ADMIN não pode ser suspensa.',
      );
    }

    const prisma = this.prisma as any;
    await prisma.user.update({
      where: { id },
      data: { status: UserStatus.SUSPENDED },
    });

    return { message: `Utilizador ${id} suspenso com sucesso.` };
  }
}
