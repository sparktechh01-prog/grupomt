import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { TasksController } from './tasks.controller';
import { ChecklistTemplatesController } from './checklist-templates.controller';
import { TasksService } from './tasks.service';
import { TasksPdfService } from './tasks-pdf.service';

@Module({
  imports: [NotificationsModule],
  controllers: [TasksController, ChecklistTemplatesController],
  providers: [TasksService, TasksPdfService],
  exports: [TasksService],
})
export class TasksModule {}
