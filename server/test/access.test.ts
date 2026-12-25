import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { Progress, Session, User } from "../src/models.js";
import { newStudent, useDatabase } from "./helpers.js";
import { makePdf } from "./makeFiles.js";

useDatabase();
const SCRATCH = { year: "3", experience: "some", interest: "data", hoursPerWeek: 4 };

describe("accounts", () => {
  it("hashes passwords and session tokens, and uses an httpOnly cookie", async () => {
    const app = createApp();
    const res = await request(app).post("/api/auth/signup").send({ name: "A", email: "Hash@Example.com", password: "correct horse" }).expect(201);
    const cookie = String(res.headers["set-cookie"]);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(JSON.stringify(res.body)).not.toMatch(/password|\$2/i);
    const user = await User.findOne({ email: "hash@example.com" });
    expect(user?.passwordHash).toMatch(/^\$2/);
    const session = await Session.findOne({ userId: user?._id });
    expect(cookie).not.toContain(session?.tokenHash);
  });

  it("logs out fully: the old cookie stops working", async () => {
    const app = createApp();
    const res = await request(app).post("/api/auth/signup").send({ name: "A", email: "out@example.com", password: "correct horse" });
    const cookie = String(res.headers["set-cookie"]).split(";")[0]!;
    await request(app).get("/api/path").set("Cookie", cookie).expect(200);
    await request(app).post("/api/auth/logout").set("Cookie", cookie).expect(204);
    await request(app).get("/api/path").set("Cookie", cookie).expect(401);
  });

  it("limits repeated failed logins without blocking other accounts", async () => {
    const { app, email } = await newStudent();
    const other = await newStudent(app);
    for (let i = 0; i < 5; i++) await request(app).post("/api/auth/login").send({ email, password: "wrong" }).expect(401);
    await request(app).post("/api/auth/login").send({ email, password: "correct horse" }).expect(429);
    await request(app).post("/api/auth/login").send({ email: other.email, password: "correct horse" }).expect(200);
  });

  it("refuses changes sent from another site", async () => {
    const { agent } = await newStudent();
    await agent.put("/api/path/about/scratch").set("Origin", "https://evil.example").send(SCRATCH).expect(403);
  });
});

describe("one user can never reach another user's data", () => {
  it.each([
    ["get", "/api/path"], ["get", "/api/catalog"], ["get", "/api/auth/me"], ["post", "/api/path/resume"],
    ["put", "/api/path/about/resume"], ["put", "/api/path/about/scratch"], ["put", "/api/path/role"],
    ["get", "/api/path/gaps"], ["get", "/api/path/gaps/react"], ["post", "/api/path/postings"], ["delete", "/api/path/postings/x"],
    ["post", "/api/path/plan"], ["put", "/api/path/tasks/html"], ["delete", "/api/path/tasks/html"],
  ] as const)("%s %s needs a login", async (method, url) => {
    await request(createApp())[method](url).expect(401);
  });

  it("every route touches only the signed-in user, even when another id is sent", async () => {
    const asha = await newStudent();
    const ravi = await newStudent(asha.app);
    await asha.agent.put("/api/path/about/resume").send({ skillIds: ["python"], hoursPerWeek: 5 }).expect(200);
    await asha.agent.put("/api/path/role").send({ roleId: "backend" }).expect(200);
    const ashaId = String((await User.findOne({ email: asha.email }))!._id);
    const before = (await Progress.findOne({ userId: ashaId }))!.toObject();

    // Reading
    const read = await ravi.agent.get(`/api/path?userId=${ashaId}`).expect(200);
    expect(read.body).toMatchObject({ skills: [], role: null, currentStage: 1 });
    expect((await ravi.agent.get(`/api/auth/me?userId=${ashaId}`)).body.user.email).toBe(ravi.email);
    await ravi.agent.get(`/api/path/${ashaId}`).expect(404);

    // Changing: an extra id in the body is refused, one in the URL is ignored
    await ravi.agent.put("/api/path/about/resume").send({ skillIds: ["java"], hoursPerWeek: 5, userId: ashaId }).expect(400);
    await ravi.agent.put(`/api/path/about/resume?userId=${ashaId}`).send({ skillIds: ["java"], hoursPerWeek: 5 }).expect(200);
    await ravi.agent.put(`/api/path/about/scratch?userId=${ashaId}`).send(SCRATCH).expect(200);
    await ravi.agent.put(`/api/path/role?userId=${ashaId}`).send({ roleId: "frontend" }).expect(200);
    await ravi.agent.post("/api/path/resume").field("userId", ashaId)
      .attach("resume", makePdf("A resume with plenty of readable text about Docker and Linux work"), "cv.pdf").expect(200);

    expect((await Progress.findOne({ userId: ashaId }))!.toObject()).toEqual(before);
  });
});
