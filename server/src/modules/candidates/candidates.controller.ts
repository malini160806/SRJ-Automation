import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { CandidatesService } from './candidates.service.js';
import { RegisterCandidateDto } from './dto/register-candidate.dto.js';

@Controller('candidates')
export class CandidatesController {
  constructor(private readonly candidatesService: CandidatesService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() dto: RegisterCandidateDto) {
    const candidate = await this.candidatesService.register(dto);
    return {
      candidateId: candidate.id,
      interviewId: candidate.interviewId,
      fullName: candidate.fullName,
      registrationNumber: candidate.registrationNumber,
      mobileNumber: candidate.mobileNumber,
      email: candidate.email,
      department: candidate.department,
    };
  }

  @Get(':interviewId')
  async getByInterviewId(@Param('interviewId') interviewId: string) {
    const candidate = await this.candidatesService.findByInterviewId(interviewId);
    return {
      candidateId: candidate._id.toString(),
      interviewId: candidate.interviewId,
      fullName: candidate.fullName,
      department: candidate.department,
    };
  }
}
