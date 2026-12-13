import 'dotenv/config';
import '../src/fix-dns.js';
import mongoose from 'mongoose';
import { Interview, InterviewSchema } from '../src/schemas/index.js';

const DEFAULT_DEPARTMENT = process.argv[2] ?? 'Engineering';

async function main() {
  const uri = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/interview_system';
  await mongoose.connect(uri);

  const InterviewModel = mongoose.model(Interview.name, InterviewSchema);

  const target = await InterviewModel.findOne({ department: DEFAULT_DEPARTMENT });
  if (!target) {
    console.error(`No interview found for department "${DEFAULT_DEPARTMENT}".`);
    await mongoose.disconnect();
    process.exit(1);
  }

  await InterviewModel.updateMany({ isDefault: true }, { $set: { isDefault: false } });
  target.isDefault = true;
  await target.save();

  console.log(`"${target.department}" is now the default fallback interview.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
