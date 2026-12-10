// scripts/createAdmin.ts
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { User } from "../models/user.js"; 

async function createAdmin() {
  const [, , username, password] = process.argv;

  if (!username || !password) {
    console.error("Usage: npm run create-admin -- <username> <password>");
    process.exit(1);
  }

  const mongoUri = process.env.MONGODB_URI || process.env.DATABASE_URL;
  if (!mongoUri) {
    console.error("Missing MONGO_URI or DATABASE_URL in environment variables.");
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      console.error(`User "${username}" already exists.`);
      process.exitCode = 1;
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
      username:username,
      passwordHash: hashedPassword,
      
    });

    console.log(`Admin user "${username}" created successfully.`);
  } catch (error) {
    console.error("Failed to create admin user:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin();