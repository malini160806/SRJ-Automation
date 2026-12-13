import 'dotenv/config';
import '../src/fix-dns.js';
import mongoose from 'mongoose';
import {
  Interview,
  InterviewSchema,
  Question,
  QuestionSchema,
  QuestionType,
} from '../src/schemas/index.js';

const DEPARTMENT = 'CNC & Quality';
const TITLE = 'CNC Machining & Quality Metrology Screening';
const QUESTION_DURATION_SECONDS = 30;

const QUESTIONS: Array<{ text: string; options: string[] }> = [
  { text: 'Which code gives rapid positioning?', options: ['G00', 'G01', 'G26', 'G97'] },
  {
    text: 'G02 is used for?',
    options: [
      'Clockwise circular interpolation',
      'Counterclockwise circular interpolation',
      'Dwell',
      'Feed',
    ],
  },
  { text: 'Function of threading cycle?', options: ['G10', 'G20', 'G76', 'G71'] },
  {
    text: 'M03 command stands for?',
    options: ['Spindle clockwise', 'Spindle counterclockwise', 'Coolant ON', 'Coolant OFF'],
  },
  {
    text: 'In FANUC programming, G71 is used for?',
    options: ['Finishing cycle', 'Facing cycle', 'Stock removal cycle in turning', 'Thread cutting'],
  },
  { text: 'Symbol for cylindricity?', options: ['Ø', '⌭', '○', '—'] },
  {
    text: 'In third-angle projection, top view is placed:',
    options: ['Above the front view', 'Below the front view', 'Left side', 'Right side of front view'],
  },
  { text: 'M12 × 1.75, the value 1.75 stands for?', options: ['Diameter', 'Allowance', 'Length', 'Pitch'] },
  {
    text: 'Ra on drawing specifies:',
    options: ['Hardness', 'Roundness', 'Surface roughness', 'Rolling'],
  },
  {
    text: '4 × Ø8 THRU stands for?',
    options: [
      'One hole of Ø4',
      'Eight holes of Ø4',
      'Four through holes of Ø8',
      'Eight through holes of Ø4',
    ],
  },
  {
    text: 'A Pareto chart is used to:',
    options: [
      'Identify the few major causes of most defects',
      'Calibrate gauges',
      'Measure flatness',
      'Plan tool changes',
    ],
  },
  {
    text: 'Cp equation:',
    options: [
      '6σ/(USL-LSL)',
      '(USL+LSL)/2',
      '(USL-LSL)/30',
      '(USL-LSL)/6σ',
    ],
  },
  {
    text: 'The GO end of a plug gauge checks the:',
    options: ['Upper limit of the hole', 'Lower limit of the hole', 'Roundness only', 'Surface finish'],
  },
  {
    text: 'A CMM probe tip is qualified using a:',
    options: ['Reference sphere', 'Ring bar', 'Surface plate', 'Dial gauge'],
  },
  {
    text: 'The minimum number of points to define a circle on a CMM is:',
    options: ['2', '3', '5', '8'],
  },
];

async function main() {
  const uri = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/interview_system';
  await mongoose.connect(uri);

  const InterviewModel = mongoose.model(Interview.name, InterviewSchema);
  const QuestionModel = mongoose.model(Question.name, QuestionSchema);

  const existing = await InterviewModel.findOne({ department: DEPARTMENT });
  if (existing) {
    console.log(`Interview config already exists for "${DEPARTMENT}" — skipping.`);
    await mongoose.disconnect();
    return;
  }

  const interview = await InterviewModel.create({ department: DEPARTMENT, title: TITLE, isActive: true });
  const docs = QUESTIONS.map((q, index) => ({
    interviewId: interview._id,
    type: QuestionType.MCQ,
    text: q.text,
    options: q.options,
    durationSeconds: QUESTION_DURATION_SECONDS,
    orderIndex: index,
  }));
  await QuestionModel.insertMany(docs);

  console.log(`Seeded "${DEPARTMENT}" with ${docs.length} questions.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
