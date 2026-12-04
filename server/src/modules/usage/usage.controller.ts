import { Roles } from '@app/common/decorators/roles.decorator';
import { UserRole } from '@app/common/enum';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Delete,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CreateUsageEventDto,
  ReportRequestBodyDto,
  UsageQuery,
} from './dto/index.dto';
import { UsageService } from './usage.service';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Usage')
@Controller('v1/usage')
export class UsageController {
  constructor(private readonly usageService: UsageService) {}

  @Get('users')
  @ApiOperation({ summary: 'Get users' })
  async getAllUsers() {
    return await this.usageService.getAll();
  }

  @Post()
  @ApiOperation({
    summary: 'Submit a usage event (201 new, 200 duplicate event_id)',
  })
  async createUsageEvent(
    @Body() dto: CreateUsageEventDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const event = await this.usageService.createUsageEvent(dto);
    res.status(event.duplicate ? HttpStatus.OK : HttpStatus.CREATED);
    return event;
  }

  @Get(':userId')
  @ApiOperation({ summary: 'Get current usage and billing information' })
  async getUserUsage(@Param('userId') userId: string) {
    return await this.usageService.getUserUsageSummary(userId);
  }

  @Delete(':userId')
  @ApiOperation({ summary: 'Get current usage and billing information' })
  async resetUsage(@Param('userId') userId: string) {
    return await this.usageService.resetUsageSummary(userId);
  }

  @Get()
  @ApiOperation({ summary: 'Query usage events' })
  async queryUsageEvents(@Query() query: UsageQuery) {
    return await this.usageService.getUsageEvents(query);
  }

  @Post('reports/:userId')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Generate a usage report (async)' })
  async generateReport(
    @Param('userId') userId: string,
    @Body() dto: ReportRequestBodyDto,
  ) {
    return await this.usageService.generateReport({
      ...dto,
      userId,
    });
  }

  @Get('reports/status/:reportId')
  @ApiOperation({ summary: 'Check report generation status' })
  async getReportStatus(@Param('reportId') id: string) {
    return await this.usageService.getReportStatus(id);
  }

  @Get('reports/:reportId/download')
  @ApiOperation({ summary: 'Download a finished report' })
  async downloadReport(@Param('reportId') id: string) {
    const file = await this.usageService.downloadReport(id);
    return new StreamableFile(file.body, {
      type: file.contentType,
      disposition: `attachment; filename="${file.filename}"`,
    });
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('billing/:userId')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Process monthly billing (admin only)' })
  async processBilling(@Param('userId') userId: string) {
    return await this.usageService.generateMonthlyBilling(userId);
  }
}
