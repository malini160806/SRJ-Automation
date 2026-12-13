import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Candidate, CandidateDocument } from '../../schemas/index.js';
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
  ) {}

  async register(dto: RegisterCandidateDto): Promise<Candidate & { id: string }> {
    const email = dto.email.toLowerCase().trim();
    const registrationNumber = dto.registrationNumber.trim();

    // Registration/email/interviewId all have unique indexes, so rather than
    // paying for two pre-check round trips before every insert, we just
    // attempt the insert and let the index catch a real collision — only the
    // single write happens in the (overwhelmingly common) success case.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const candidate = await this.candidateModel.create({
          fullName: dto.fullName.trim(),
          registrationNumber,
          mobileNumber: dto.mobileNumber.trim(),
          email,
          department: dto.department.trim(),
          interviewId: generateInterviewId(),
        });
        return { ...candidate.toObject(), id: candidate._id.toString() };
      } catch (err) {
        if (!isDuplicateKeyError(err)) throw err;

        const field = Object.keys(err.keyPattern ?? {})[0];
        if (field === 'interviewId') {
          continue; // astronomically rare collision — regenerate and retry
        }
        if (field === 'registrationNumber' || field === 'email') {
          const label = field === 'registrationNumber' ? 'registration number' : 'email';
          throw new ConflictException(
            `A candidate has already registered with this ${label}. Duplicate submissions are not allowed.`,
          );
        }
        throw err;
      }
    }

    throw new ConflictException('Could not generate a unique interview ID. Please try again.');
  }

  async findByInterviewId(interviewId: string): Promise<CandidateDocument> {
    const candidate = await this.candidateModel.findOne({ interviewId: interviewId.trim() });
    if (!candidate) {
      throw new NotFoundException('No candidate found for this Interview ID.');
    }
    return candidate;
  }
}
