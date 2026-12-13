import 'dotenv/config';
import '../src/fix-dns.js';
import mongoose from 'mongoose';

const CANDIDATE_DATA_COLLECTIONS = [
  'candidates',
  'interview_sessions',
  'candidate_answers',
  'activity_logs',
  'camera_monitoring_logs',
];

async function main() {
  const uri = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/interview_system';
  await mongoose.connect(uri);
  const db = mongoose.connection.db!;

  console.log(`Connected to ${uri}\n`);

  for (const name of CANDIDATE_DATA_COLLECTIONS) {
    const { deletedCount } = await db.collection(name).deleteMany({});
    console.log(`${name}: deleted ${deletedCount} document(s)`);
  }

  await db.collection('counters').deleteOne({ _id: 'candidateInterviewId' as unknown as never });
  console.log('counters: reset candidateInterviewId sequence (next ID will be TEST-SRJ001)');

  await mongoose.disconnect();
  console.log('\nDone. Admin dashboard is now empty.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
