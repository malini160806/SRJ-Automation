import 'dotenv/config';
import '../src/fix-dns.js';
import mongoose from 'mongoose';

const COLLECTIONS = [
  'candidates',
  'interviews',
  'questions',
  'interview_sessions',
  'candidate_answers',
  'activity_logs',
  'camera_monitoring_logs',
  'admins',
];

async function main() {
  const uri = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/interview_system';
  await mongoose.connect(uri);
  const db = mongoose.connection.db!;

  console.log(`Connected to ${uri}\n`);

  const filterArg = process.argv[2];

  for (const name of COLLECTIONS) {
    const count = await db.collection(name).countDocuments();
    console.log(`${name}: ${count} document(s)`);
    if (filterArg === name || filterArg === 'all') {
      const docs = await db.collection(name).find().sort({ _id: -1 }).limit(5).toArray();
      console.log(JSON.stringify(docs, null, 2));
      console.log('');
    }
  }

  if (!filterArg) {
    console.log('\nTip: run "npm run db:peek -- <collection-name>" (or "all") to see the latest 5 documents.');
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
