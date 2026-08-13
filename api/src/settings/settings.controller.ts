import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Roles, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { STAFF_ROLES } from '../users/enums/user-role.enum';
import { RequireSection } from '../access-control/require-section.decorator';
import { PermissionLevel, PermissionSection } from '../generated/prisma/client';
import { CompanySettingsService } from './company-settings.service';
import { ImportantDatesService } from './important-dates.service';
import { TagsService } from './tags.service';
import { SettingListItemsService } from './setting-list-items.service';
import { UpdateCompanySettingsDto } from './dto/update-company-settings.dto';
import { CreateImportantDateDto } from './dto/create-important-date.dto';
import { UpdateImportantDateDto } from './dto/update-important-date.dto';
import { ListImportantDatesQueryDto } from './dto/list-important-dates-query.dto';
import { CreateTagDto } from './dto/create-tag.dto';
import {
  CreateSettingListItemDto,
  SETTING_CATEGORIES,
  type SettingCategory,
} from './dto/create-setting-list-item.dto';

const MANAGE_ROLES = STAFF_ROLES;
const READ_ROLES = STAFF_ROLES;

@Controller('api/settings')
export class SettingsController {
  constructor(
    private readonly companySettingsService: CompanySettingsService,
    private readonly importantDatesService: ImportantDatesService,
    private readonly tagsService: TagsService,
    private readonly settingListItemsService: SettingListItemsService,
  ) {}

  @Get('company')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.SETTINGS, PermissionLevel.VIEW)
  getCompanySettings() {
    return this.companySettingsService.get();
  }

  @Patch('company')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.SETTINGS, PermissionLevel.EDIT)
  updateCompanySettings(
    @Body() dto: UpdateCompanySettingsDto,
    @Session() session: UserSession,
  ) {
    return this.companySettingsService.update(dto, session.user.id);
  }

  @Post('important-dates')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.SETTINGS, PermissionLevel.EDIT)
  createImportantDate(
    @Body() dto: CreateImportantDateDto,
    @Session() session: UserSession,
  ) {
    return this.importantDatesService.create(dto, session.user.id);
  }

  @Get('important-dates')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.SETTINGS, PermissionLevel.VIEW)
  findAllImportantDates(@Query() query: ListImportantDatesQueryDto) {
    return this.importantDatesService.findAll(query);
  }

  @Get('important-dates/:id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.SETTINGS, PermissionLevel.VIEW)
  findOneImportantDate(@Param('id') id: string) {
    return this.importantDatesService.findOne(id);
  }

  @Patch('important-dates/:id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.SETTINGS, PermissionLevel.EDIT)
  updateImportantDate(
    @Param('id') id: string,
    @Body() dto: UpdateImportantDateDto,
    @Session() session: UserSession,
  ) {
    return this.importantDatesService.update(id, dto, session.user.id);
  }

  @Delete('important-dates/:id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.SETTINGS, PermissionLevel.EDIT)
  removeImportantDate(
    @Param('id') id: string,
    @Session() session: UserSession,
  ) {
    return this.importantDatesService.remove(id, session.user.id);
  }

  // ── Tags ──────────────────────────────────────────────────────────────────

  @Get('tags')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.SETTINGS, PermissionLevel.VIEW)
  listTags() {
    return this.tagsService.findAll();
  }

  @Post('tags')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.SETTINGS, PermissionLevel.EDIT)
  createTag(@Body() dto: CreateTagDto, @Session() session: UserSession) {
    return this.tagsService.create(dto.name, session.user.id);
  }

  @Delete('tags/:id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.SETTINGS, PermissionLevel.EDIT)
  removeTag(@Param('id') id: string, @Session() session: UserSession) {
    return this.tagsService.remove(id, session.user.id);
  }

  // ── Setting list items (subcategorias, tipos de evento, condicionantes) ──

  @Get('list-items')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.SETTINGS, PermissionLevel.VIEW)
  listItems(@Query('category') category: string) {
    if (!SETTING_CATEGORIES.includes(category as SettingCategory)) {
      return [];
    }
    return this.settingListItemsService.findAll(category as SettingCategory);
  }

  @Post('list-items')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.SETTINGS, PermissionLevel.EDIT)
  createItem(
    @Body() dto: CreateSettingListItemDto,
    @Session() session: UserSession,
  ) {
    return this.settingListItemsService.create(dto, session.user.id);
  }

  @Delete('list-items/:id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.SETTINGS, PermissionLevel.EDIT)
  removeItem(@Param('id') id: string, @Session() session: UserSession) {
    return this.settingListItemsService.remove(id, session.user.id);
  }
}
