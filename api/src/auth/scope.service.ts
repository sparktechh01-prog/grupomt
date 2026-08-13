import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class ScopeService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Returns the list of project IDs the caller is allowed to operate on.
   * Returns null for global roles (no restriction).
   */
  async getProjectScope(
    userId: string,
    role: string,
  ): Promise<string[] | null> {
    if (role === 'PROJECT_MANAGER') {
      const projects = await this.prisma.project.findMany({
        where: { supervisorId: userId },
        select: { id: true },
      });
      return projects.map((p) => p.id);
    }
    return null; // global — no restriction
  }

  /** Returns the caller's scope for the /api/scope endpoint. */
  async getScope(userId: string, role: string) {
    const projectIds = await this.getProjectScope(userId, role);
    return { projectIds };
  }
}
