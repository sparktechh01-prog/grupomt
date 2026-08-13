import { Module } from '@nestjs/common';
import { SettingsController } from './settings.controller';
import { CompanySettingsService } from './company-settings.service';
import { ImportantDatesService } from './important-dates.service';
import { TagsService } from './tags.service';
import { SettingListItemsService } from './setting-list-items.service';

@Module({
  controllers: [SettingsController],
  providers: [
    CompanySettingsService,
    ImportantDatesService,
    TagsService,
    SettingListItemsService,
  ],
  exports: [
    CompanySettingsService,
    ImportantDatesService,
    TagsService,
    SettingListItemsService,
  ],
})
export class SettingsModule {}
