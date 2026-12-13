import 'dotenv/config';
import '../src/fix-dns.js';
import mongoose from 'mongoose';
import { Question, QuestionSchema, QuestionType } from '../src/schemas/index.js';

const MCQ_DURATION_SECONDS = 50;

async function main() {
  const uri = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/interview_system';
  await mongoose.connect(uri);

  const QuestionModel = mongoose.model(Question.name, QuestionSchema);

  const result = await QuestionModel.updateMany(
    { type: QuestionType.MCQ },
    { $set: { durationSeconds: MCQ_DURATION_SECONDS } },
  );

  console.log(`Updated ${result.modifiedCount} MCQ question(s) to ${MCQ_DURATION_SECONDS}s each.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
