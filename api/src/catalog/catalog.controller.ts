import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Roles, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { STAFF_ROLES } from '../users/enums/user-role.enum';
import { RequireSection } from '../access-control/require-section.decorator';
import { PermissionLevel, PermissionSection } from '../generated/prisma/client';
import { CatalogService } from './catalog.service';
import { CreateCatalogItemDto } from './dto/create-catalog-item.dto';
import { UpdateCatalogItemDto } from './dto/update-catalog-item.dto';
import { ListCatalogItemsQueryDto } from './dto/list-catalog-items-query.dto';
import { SetBundleItemsDto } from './dto/set-bundle-items.dto';
import { CreateEquipmentAllocationDto } from './dto/create-equipment-allocation.dto';
import { ListEquipmentAllocationsQueryDto } from './dto/list-equipment-allocations-query.dto';

const MANAGE_ROLES = STAFF_ROLES;
const READ_ROLES = STAFF_ROLES;
const ALLOCATION_MANAGE_ROLES = STAFF_ROLES;

@Controller('api/catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Post()
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CATALOG, PermissionLevel.EDIT)
  create(@Body() dto: CreateCatalogItemDto, @Session() session: UserSession) {
    return this.catalogService.create(dto, session.user.id);
  }

  @Get()
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.CATALOG, PermissionLevel.VIEW)
  findAll(@Query() query: ListCatalogItemsQueryDto) {
    return this.catalogService.findAll(query);
  }

  @Get('allocations')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.CATALOG, PermissionLevel.VIEW)
  listEquipmentAllocations(@Query() query: ListEquipmentAllocationsQueryDto) {
    return this.catalogService.listEquipmentAllocations(query);
  }

  @Post('allocations')
  @Roles(ALLOCATION_MANAGE_ROLES)
  @RequireSection(PermissionSection.CATALOG, PermissionLevel.EDIT)
  createEquipmentAllocation(
    @Body() dto: CreateEquipmentAllocationDto,
    @Session() session: UserSession,
  ) {
    return this.catalogService.createEquipmentAllocation(dto, session.user.id);
  }

  @Delete('allocations/:id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CATALOG, PermissionLevel.EDIT)
  removeEquipmentAllocation(
    @Param('id') id: string,
    @Session() session: UserSession,
  ) {
    return this.catalogService.removeEquipmentAllocation(id, session.user.id);
  }

  @Get(':id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.CATALOG, PermissionLevel.VIEW)
  findOne(@Param('id') id: string) {
    return this.catalogService.findOne(id);
  }

  @Patch(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CATALOG, PermissionLevel.EDIT)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCatalogItemDto,
    @Session() session: UserSession,
  ) {
    return this.catalogService.update(id, dto, session.user.id);
  }

  @Delete(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CATALOG, PermissionLevel.EDIT)
  remove(@Param('id') id: string, @Session() session: UserSession) {
    return this.catalogService.remove(id, session.user.id);
  }

  @Put(':id/bundle-items')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CATALOG, PermissionLevel.EDIT)
  setBundleItems(
    @Param('id') id: string,
    @Body() dto: SetBundleItemsDto,
    @Session() session: UserSession,
  ) {
    return this.catalogService.setBundleItems(id, dto, session.user.id);
  }
}
