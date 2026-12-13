import { Model } from 'mongoose';
import { CounterDocument } from '../schemas/index.js';

const COUNTER_ID = 'candidateInterviewId';

export async function generateInterviewId(counterModel: Model<CounterDocument>): Promise<string> {
  const counter = await counterModel.findByIdAndUpdate(
    COUNTER_ID,
    { $inc: { seq: 1 } },
    { new: true, upsert: true },
  );
  return `TEST-SRJ${String(counter!.seq).padStart(3, '0')}`;
}
