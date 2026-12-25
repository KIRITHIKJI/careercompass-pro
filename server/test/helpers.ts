import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll } from "vitest";
import { createApp } from "../src/app.js";

/** Each test file gets its own temporary database, so files can run side by side. */
export function useDatabase() {
  let mongo: MongoMemoryServer;
  beforeAll(async () => {
    mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });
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

const PAD = "You will join a friendly team, take part in planning, and learn from regular feedback. ".repeat(4);
let made = 0;
/** A posting body for tests only. The count keeps each one unique. */
export const posting = (needs: string, extra = "") => ({ title: `Intern ${++made}`, company: "Test Company", text: `Test posting ${made}. ${PAD}\nYou must know ${needs}.\n${extra}` });

/** A student who has finished stages 1 and 2 with these resume skills. */
export async function readyStudent(app: ReturnType<typeof createApp>, skillIds: string[], roleId = "fullstack", hoursPerWeek = 10) {
  const s = await newStudent(app);
  await s.agent.put("/api/path/about/resume").send({ skillIds, hoursPerWeek }).expect(200);
  await s.agent.put("/api/path/role").send({ roleId }).expect(200);
  return s;
}
