import { Model } from 'mongoose';
import { Interview, InterviewDocument } from '../schemas/index.js';
import { departmentMatcher } from './department-match.js';

/**
 * Finds the interview to use for a candidate's (freely typed) department.
 * Falls back to the designated default interview, then to any active
 * interview, so a candidate is never blocked just because what they typed
 * doesn't exactly match a configured department.
 *
 * Fetches the exact-match and default candidates in a single round trip
 * (rather than two sequential queries) since the exact match essentially
 * never hits in the common single-interview setup — every lookup would
 * otherwise pay for a guaranteed-to-miss query before trying the default.
 */
export async function resolveInterviewForDepartment(
  interviewModel: Model<InterviewDocument>,
  department: string,
): Promise<InterviewDocument | null> {
  const exactMatcher = departmentMatcher(department);

  const candidates = await interviewModel
    .find({
      isActive: true,
      $or: [{ department: exactMatcher }, { isDefault: true }],
    })
    .limit(5);

  const exact = candidates.find((c) => exactMatcher.test(c.department));
  if (exact) return exact;

  const fallback = candidates.find((c) => c.isDefault);
  if (fallback) return fallback;

  return interviewModel.findOne({ isActive: true }).sort({ createdAt: 1 });
}
