import { Controller, Get, Param } from '@nestjs/common';
import { InterviewsService } from './interviews.service.js';

@Controller('interviews')
export class InterviewsController {
  constructor(private readonly interviewsService: InterviewsService) {}

  @Get('departments')
  async listDepartments() {
    return this.interviewsService.listDepartments();
  }

  @Get('department/:department')
  async getForDepartment(@Param('department') department: string) {
    const { interview, questions } =
      await this.interviewsService.getActiveInterviewForDepartment(department);

    const totalDurationSeconds = questions.reduce((sum, q) => sum + q.durationSeconds, 0);

    return {
      interviewId: interview._id.toString(),
      title: interview.title,
      department: interview.department,
      totalDurationSeconds,
      questions: questions.map((q, index) => ({
        questionId: q._id.toString(),
        order: index + 1,
        type: q.type,
        text: q.text,
        options: q.options ?? null,
        imageUrl: q.imageUrl ?? null,
        durationSeconds: q.durationSeconds,
      })),
    };
  }
}
