import 'dotenv/config';
import '../src/fix-dns.js';
import mongoose from 'mongoose';
import { Interview, InterviewSchema, Question, QuestionSchema } from '../src/schemas/index.js';

const DEPARTMENTS_TO_REMOVE = ['Engineering', 'Sales', 'Human Resources'];
const SOLE_DEPARTMENT = 'CNC & Quality';

async function main() {
  const uri = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/interview_system';
  await mongoose.connect(uri);

  const InterviewModel = mongoose.model(Interview.name, InterviewSchema);
  const QuestionModel = mongoose.model(Question.name, QuestionSchema);

  const interviews = await InterviewModel.find({ department: { $in: DEPARTMENTS_TO_REMOVE } });
  for (const interview of interviews) {
    const { deletedCount } = await QuestionModel.deleteMany({ interviewId: interview._id });
    await InterviewModel.deleteOne({ _id: interview._id });
    console.log(`Removed "${interview.department}" interview and ${deletedCount} question(s).`);
  }

  const sole = await InterviewModel.findOne({ department: SOLE_DEPARTMENT });
  if (!sole) {
    console.error(`"${SOLE_DEPARTMENT}" interview not found — nothing left to serve as default!`);
    await mongoose.disconnect();
    process.exit(1);
  }
  if (!sole.isDefault) {
    sole.isDefault = true;
    await sole.save();
    console.log(`Marked "${SOLE_DEPARTMENT}" as the default interview.`);
  } else {
    console.log(`"${SOLE_DEPARTMENT}" is already the default interview.`);
  }

  const remaining = await InterviewModel.find().select('department isActive isDefault');
  console.log('Remaining interviews:', remaining.map((i) => `${i.department} (default=${i.isDefault})`));

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
