import 'dotenv/config';
import '../src/fix-dns.js';
import mongoose from 'mongoose';
import { Interview, InterviewSchema, Question, QuestionSchema, QuestionType } from '../src/schemas/index.js';

const DEPARTMENT = 'CNC & Quality';
const QUESTION_DURATION_SECONDS = 30 * 60;

const QUESTIONS: Array<{ text: string; imageUrl: string }> = [
  {
    text: 'Write a program to machine a step-turning profile in the turning machine, as shown in the drawing.',
    imageUrl: '/part-b/question-1.png',
  },
  {
    text: 'Write a program to machine the component using threading and grooving cycles to machine the following component.',
    imageUrl: '/part-b/question-2.png',
  },
  {
    text: 'Write a milling program to machine this job in a Vertical Machining Centre (VMC).',
    imageUrl: '/part-b/question-3.png',
  },
];

async function main() {
  const uri = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/interview_system';
  await mongoose.connect(uri);

  const InterviewModel = mongoose.model(Interview.name, InterviewSchema);
  const QuestionModel = mongoose.model(Question.name, QuestionSchema);

  const interview = await InterviewModel.findOne({ department: DEPARTMENT });
  if (!interview) {
    console.error(`No interview found for department "${DEPARTMENT}". Run seed-cnc-quality first.`);
    await mongoose.disconnect();
    process.exit(1);
  }

  const existingCount = await QuestionModel.countDocuments({ interviewId: interview._id });
  const alreadyHasPartB = await QuestionModel.findOne({
    interviewId: interview._id,
    text: QUESTIONS[0].text,
  });
  if (alreadyHasPartB) {
    console.log('Part B questions already exist for this interview — skipping.');
    await mongoose.disconnect();
    return;
  }

  const docs = QUESTIONS.map((q, index) => ({
    interviewId: interview._id,
    type: QuestionType.DESCRIPTIVE,
    text: q.text,
    options: null,
    imageUrl: q.imageUrl,
    durationSeconds: QUESTION_DURATION_SECONDS,
    orderIndex: existingCount + index,
  }));
  await QuestionModel.insertMany(docs);

  console.log(`Appended ${docs.length} Part B question(s) to "${DEPARTMENT}" (30 min each).`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
