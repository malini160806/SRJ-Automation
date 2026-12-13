import 'dotenv/config';
import '../src/fix-dns.js';
import * as bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { Admin, AdminSchema } from '../src/schemas/index.js';

// This system runs a single shared interview ("CNC & Quality") for every
// candidate regardless of what department they type — see
// scripts/seed-cnc-quality.ts and scripts/seed-cnc-partb.ts for that
// question set. This script only ensures the admin user exists.

async function main() {
  const uri = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/interview_system';
  await mongoose.connect(uri);

  const AdminModel = mongoose.model(Admin.name, AdminSchema);

  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? 'admin@interview.local').toLowerCase();
  const existingAdmin = await AdminModel.findOne({ email: adminEmail });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe123!', 10);
    await AdminModel.create({ email: adminEmail, passwordHash, name: 'Administrator' });
    console.log(`Created admin user: ${adminEmail}`);
  } else {
    console.log(`Admin user already exists: ${adminEmail}`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
