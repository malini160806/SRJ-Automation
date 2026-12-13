import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Interview, InterviewDocument, Question, QuestionDocument } from '../../schemas/index.js';
import { resolveInterviewForDepartment } from '../../common/resolve-interview.js';

@Injectable()
export class InterviewsService {
  constructor(
    @InjectModel(Interview.name) private readonly interviewModel: Model<InterviewDocument>,
    @InjectModel(Question.name) private readonly questionModel: Model<QuestionDocument>,
  ) {}

  async getActiveInterviewForDepartment(department: string) {
    const interview = await resolveInterviewForDepartment(this.interviewModel, department);
    if (!interview) {
      throw new NotFoundException('No interviews are configured yet. Please contact the administrator.');
    }
    const questions = await this.questionModel
      .find({ interviewId: interview._id })
      .sort({ orderIndex: 1 });

    if (questions.length === 0) {
      throw new NotFoundException(`Interview for "${department}" has no questions configured.`);
    }

    return { interview, questions };
  }

  async listDepartments(): Promise<string[]> {
    const interviews = await this.interviewModel.find({ isActive: true }).select('department');
    return interviews.map((i) => i.department);
  }
}
