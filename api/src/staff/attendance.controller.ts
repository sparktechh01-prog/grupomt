import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Roles, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { STAFF_ROLES } from '../users/enums/user-role.enum';
import { RequireSection } from '../access-control/require-section.decorator';
import { UPLOAD_OPTIONS } from '../common/upload.constants';
import { PermissionLevel, PermissionSection } from '../generated/prisma/client';
import { AttendanceService } from './attendance.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { ListAttendanceQueryDto } from './dto/list-attendance-query.dto';

const MANAGE_ROLES = STAFF_ROLES;
const READ_ROLES = STAFF_ROLES;

@Controller('api/attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post()
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.HR_ATTENDANCE, PermissionLevel.EDIT)
  @UseInterceptors(FileInterceptor('justificationDoc', UPLOAD_OPTIONS))
  create(
    @Body() dto: CreateAttendanceDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Session() session: UserSession,
  ) {
    return this.attendanceService.createWithDoc(dto, file, session.user.id);
  }

  @Get()
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.HR_ATTENDANCE, PermissionLevel.VIEW)
  findAll(@Query() query: ListAttendanceQueryDto) {
    return this.attendanceService.findAll(query);
  }

  @Get('summary/:staffId')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.HR_ATTENDANCE, PermissionLevel.VIEW)
  monthlySummary(
    @Param('staffId') staffId: string,
    @Query('year', ParseIntPipe) year: number,
    @Query('month', ParseIntPipe) month: number,
  ) {
    return this.attendanceService.monthlySummary(staffId, year, month);
  }

  // ── Folhas de presença ────────────────────────────────────────────────────

  @Get('sheets')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.HR_ATTENDANCE, PermissionLevel.VIEW)
  listSheets(
    @Query('staffId') staffId: string,
    @Query('year') year?: string,
    @Query('month') month?: string,
  ) {
    return this.attendanceService.listSheets(
      staffId,
      year ? Number(year) : undefined,
      month ? Number(month) : undefined,
    );
  }

  @Post('sheets')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.HR_ATTENDANCE, PermissionLevel.EDIT)
  @UseInterceptors(FileInterceptor('file', UPLOAD_OPTIONS))
  uploadSheet(
    @Body('staffId') staffId: string,
    @Body('year') year: string,
    @Body('month') month: string,
    @Body('displayName') displayName: string | undefined,
    @UploadedFile() file: Express.Multer.File,
    @Session() session: UserSession,
  ) {
    return this.attendanceService.uploadSheet(
      staffId,
      Number(year),
      Number(month),
      file,
      session.user.id,
      displayName,
    );
  }

  @Patch('sheets/:id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.HR_ATTENDANCE, PermissionLevel.EDIT)
  renameSheet(
    @Param('id') id: string,
    @Body('fileName') fileName: string,
    @Session() session: UserSession,
  ) {
    return this.attendanceService.renameSheet(id, fileName, session.user.id);
  }

  @Delete('sheets/:id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.HR_ATTENDANCE, PermissionLevel.EDIT)
  deleteSheet(@Param('id') id: string, @Session() session: UserSession) {
    return this.attendanceService.deleteSheet(id, session.user.id);
  }

  // ── Registos individuais ──────────────────────────────────────────────────

  @Get(':id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.HR_ATTENDANCE, PermissionLevel.VIEW)
  findOne(@Param('id') id: string) {
    return this.attendanceService.findOne(id);
  }

  @Patch(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.HR_ATTENDANCE, PermissionLevel.EDIT)
  @UseInterceptors(FileInterceptor('justificationDoc', UPLOAD_OPTIONS))
  update(
    @Param('id') id: string,
    @Body() dto: UpdateAttendanceDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Session() session: UserSession,
  ) {
    return this.attendanceService.updateWithDoc(id, dto, file, session.user.id);
  }

  @Delete(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.HR_ATTENDANCE, PermissionLevel.EDIT)
  remove(@Param('id') id: string, @Session() session: UserSession) {
    return this.attendanceService.remove(id, session.user.id);
  }
}
