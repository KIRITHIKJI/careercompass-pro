import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll } from "vitest";
import { createApp } from "../src/app.js";

/** Each test file gets its own temporary database, so files can run side by side. */
export function useDatabase() {
  let mongo: MongoMemoryServer;
  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  });
  afterAll(async () => { await mongoose.disconnect(); await mongo?.stop(); });
}

let n = 0;
export async function newStudent(app = createApp()) {
  const agent = request.agent(app);
  const email = `student${++n}@example.com`;
  await agent.post("/api/auth/signup").send({ name: "Test Student", email, password: "correct horse" }).expect(201);
  return { agent, email, app };
}
