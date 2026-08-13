import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { NotificationType } from '../generated/prisma/client';

export interface CreateNotificationDto {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async enqueue(dto: CreateNotificationDto): Promise<void> {
    try {
      await this.prisma.notification.create({ data: dto });
    } catch (err) {
      this.logger.error(`Falha ao criar notificação para ${dto.userId}:`, err);
    }
  }

  async createMany(dtos: CreateNotificationDto[]): Promise<void> {
    if (dtos.length === 0) return;
    try {
      await this.prisma.notification.createMany({ data: dtos });
    } catch (err) {
      this.logger.error('Falha ao criar notificações em lote:', err);
    }
  }

  async findOwn(userId: string, onlyUnread = false, page = 1, limit = 50) {
    const where = {
      userId,
      ...(onlyUnread && { readAt: null }),
    };
    const take = Math.min(limit, 100);
    const skip = (page - 1) * take;

    const [data, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.notification.count({ where }),
    ]);

    return { data, total, page, limit: take };
  }

  async markRead(id: string, userId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id, userId },
    });
    if (!notification) return null;
    return this.prisma.notification.update({
      where: { id },
      data: { readAt: new Date() },
    });
  }

  async markAllRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
  }
}
