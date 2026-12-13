import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Candidate, CandidateDocument, Counter, CounterDocument } from '../../schemas/index.js';
import { generateInterviewId } from '../../common/generate-interview-id.js';
import { RegisterCandidateDto } from './dto/register-candidate.dto.js';

interface MongoDuplicateKeyError {
  code: number;
  keyPattern?: Record<string, unknown>;
}

function isDuplicateKeyError(err: unknown): err is MongoDuplicateKeyError {
  return typeof err === 'object' && err !== null && (err as { code?: unknown }).code === 11000;
}

@Injectable()
export class CandidatesService {
  constructor(
    @InjectModel(Candidate.name) private readonly candidateModel: Model<CandidateDocument>,
    @InjectModel(Counter.name) private readonly counterModel: Model<CounterDocument>,
  ) {}

  async register(dto: RegisterCandidateDto): Promise<Candidate & { id: string }> {
    const email = dto.email.toLowerCase().trim();
    const registrationNumber = dto.registrationNumber.trim();
    const interviewId = await generateInterviewId(this.counterModel);

    try {
      const candidate = await this.candidateModel.create({
        fullName: dto.fullName.trim(),
        registrationNumber,
        mobileNumber: dto.mobileNumber.trim(),
        email,
        department: dto.department.trim(),
        interviewId,
      });
      return { ...candidate.toObject(), id: candidate._id.toString() };
    } catch (err) {
      if (!isDuplicateKeyError(err)) throw err;

      const field = Object.keys(err.keyPattern ?? {})[0];
      if (field === 'registrationNumber' || field === 'email') {
        const label = field === 'registrationNumber' ? 'registration number' : 'email';
        throw new ConflictException(
          `A candidate has already registered with this ${label}. Duplicate submissions are not allowed.`,
        );
      }
      throw err;
    }
  }

  async findByInterviewId(interviewId: string): Promise<CandidateDocument> {
    const candidate = await this.candidateModel.findOne({ interviewId: interviewId.trim() });
    if (!candidate) {
      throw new NotFoundException('No candidate found for this Test ID.');
    }
    return candidate;
  }
}
