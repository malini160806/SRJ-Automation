import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { SessionsService } from './sessions.service.js';
import { StartSessionDto } from './dto/start-session.dto.js';
import { SubmitAnswerDto } from './dto/submit-answer.dto.js';
import { LogActivityDto } from './dto/log-activity.dto.js';
import { LogCameraEventDto } from './dto/log-camera-event.dto.js';
import { TerminateSessionDto } from './dto/terminate-session.dto.js';

@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Post('start')
  @HttpCode(HttpStatus.CREATED)
  start(@Body() dto: StartSessionDto) {
    return this.sessionsService.startSession(dto);
  }

  @Get(':sessionId')
  getStatus(@Param('sessionId') sessionId: string) {
    return this.sessionsService.getSessionStatus(sessionId);
  }

  @Post(':sessionId/answers')
  submitAnswer(@Param('sessionId') sessionId: string, @Body() dto: SubmitAnswerDto) {
    return this.sessionsService.submitAnswer(sessionId, dto);
  }

  @Post(':sessionId/activity')
  @HttpCode(HttpStatus.CREATED)
  logActivity(@Param('sessionId') sessionId: string, @Body() dto: LogActivityDto) {
    return this.sessionsService.logActivity(sessionId, dto);
  }

  @Post(':sessionId/camera-events')
  @HttpCode(HttpStatus.CREATED)
  logCameraEvent(@Param('sessionId') sessionId: string, @Body() dto: LogCameraEventDto) {
    return this.sessionsService.logCameraEvent(sessionId, dto);
  }

  @Post(':sessionId/terminate')
  terminate(@Param('sessionId') sessionId: string, @Body() dto: TerminateSessionDto) {
    return this.sessionsService.terminateSession(sessionId, dto.reason);
  }
}
