import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { Posting, Progress, User } from "../src/models.js";
import { newStudent, posting, readyStudent, useDatabase } from "./helpers.js";

useDatabase();
const app = createApp();
const ids = (l: { id: string }[]) => l.map((s) => s.id);
const LINK = { link: "https://github.com/example/work" };
type Agent = Awaited<ReturnType<typeof newStudent>>["agent"];
const add = async (agent: Agent, n: number, needs: string) => { for (let i = 0; i < n; i++) await agent.post("/api/path/postings").send(posting(needs)).expect(201); };

describe("stages 3 to 5", () => {
  it("opens stage 4 with a plan and stage 5 at 60%, and keeps stage 5 open for that role only", async () => {
    const { agent } = await readyStudent(app, ["react", "git"], "frontend");
    await agent.put("/api/path/tasks/html").send(LINK).expect(403);
    await add(agent, 10, "React and Docker");
    let me = (await agent.get("/api/path")).body;
    expect([me.currentStage, me.matchScore]).toEqual([3, 50]);
    me = (await agent.post("/api/path/plan").send({}).expect(200)).body;
    expect(me.currentStage).toBe(4);
    expect(me.stages[4]).toMatchObject({ state: "locked", note: expect.stringContaining("60%") });

    // Docker needs Linux first, which no posting asked for
    expect(ids(me.plan.thisWeek)).toEqual(["linux", "docker"]);
    expect(me.plan.thisWeek[0].neededFor).toBe("Docker");
    await agent.put("/api/path/tasks/linux").send(LINK).expect(200);
    me = (await agent.put("/api/path/tasks/docker").send(LINK).expect(200)).body;
    expect([me.currentStage, me.matchScore]).toEqual([5, 100]);

    me = (await agent.delete("/api/path/tasks/docker").expect(200)).body;
    expect([me.currentStage, me.matchScore]).toEqual([5, 50]);
    expect(ids(me.plan.thisWeek)).toEqual(["docker"]);

    me = (await agent.put("/api/path/role").send({ roleId: "backend" })).body;
    expect(me.currentStage).toBe(4);
    me = (await agent.put("/api/path/role").send({ roleId: "frontend" })).body;
    expect(me.currentStage).toBe(5);
  });

  it("asks for hours before planning when an old account has none", async () => {
    const { agent, email } = await readyStudent(app, ["git"], "backend");
    await Progress.updateOne({ userId: (await User.findOne({ email }))!._id }, { $unset: { hoursPerWeek: 1 } });
    expect((await agent.post("/api/path/plan").send({}).expect(400)).body.error.code).toBe("hours_needed");
    expect((await agent.post("/api/path/plan").send({ hoursPerWeek: 4 }).expect(200)).body.hoursPerWeek).toBe(4);
  });
});

describe("progress is kept", () => {
  it("after editing About you and changing role; later weeks stay closed", async () => {
    const { agent } = await readyStudent(app, ["git"], "data-analyst", 8);
    let me = (await agent.post("/api/path/plan").send({})).body;
    expect(ids(me.plan.thisWeek)).toEqual(["excel"]);
    await agent.put("/api/path/tasks/sql").send(LINK).expect(403);
    await agent.put("/api/path/tasks/excel").send({ link: "javascript:alert(1)" }).expect(400);
    me = (await agent.put("/api/path/tasks/excel").send(LINK).expect(200)).body;
    expect(me.skills).toContainEqual({ id: "excel", name: "Excel", status: "learning", source: "plan" });
    expect(ids(me.plan.thisWeek)).toEqual(["sql"]);
    expect(me.plan.outdated).toBe(false);

    me = (await agent.put("/api/path/about/resume").send({ skillIds: [], hoursPerWeek: 5 })).body;
    expect(ids(me.skills)).toEqual(["excel"]);
    expect(ids(me.plan.finished)).toEqual(["excel"]);
    expect(me.plan.outdated).toBe(true);
    me = (await agent.put("/api/path/about/scratch").send({ year: "2", experience: "none", interest: "data", hoursPerWeek: 5 })).body;
    expect(ids(me.plan.finished)).toEqual(["excel"]);

    me = (await agent.put("/api/path/role").send({ roleId: "cloud-devops" })).body;
    expect(ids(me.plan.finished)).toEqual(["excel"]);
    expect(ids(me.plan.thisWeek)).toEqual(["linux"]);
    expect(me.plan.outdated).toBe(false);
  });
});

describe("one student can never reach another student's work", () => {
  it("hides who added a posting, and refuses to delete someone else's", async () => {
    const asha = await readyStudent(app, ["git"], "cloud-devops");
    const ravi = await readyStudent(app, ["git"], "cloud-devops");
    const sent = posting("Docker and Kubernetes", "Contact priya@example.com or 98765 43210.");
    await asha.agent.post("/api/path/postings").send(sent).expect(201);
    const saved = (await Posting.findOne({ title: sent.title }))!;
    expect(saved.text).not.toMatch(/priya|98765/);

    const gaps = await ravi.agent.get("/api/path/gaps").expect(200);
    const behind = await ravi.agent.get("/api/path/gaps/docker").expect(200);
    expect(gaps.body.mine).toEqual([]);
    expect(Object.keys(behind.body.postings[0]).sort()).toEqual(["company", "id", "link", "sentence", "title", "via"]);
    const ashaId = String((await User.findOne({ email: asha.email }))!._id);
    expect(JSON.stringify([gaps.body, behind.body])).not.toContain(ashaId);

    await ravi.agent.delete(`/api/path/postings/${saved._id}`).expect(404);
    expect(await Posting.countDocuments({ _id: saved._id })).toBe(1);
    await ravi.agent.post("/api/path/postings").send({ ...sent, addedBy: ashaId }).expect(400);
    await ravi.agent.post("/api/path/postings").send(sent).expect(409);
    await asha.agent.delete(`/api/path/postings/${saved._id}`).expect(200);
  });

  it("never changes another student's plan", async () => {
    const asha = await readyStudent(app, [], "data-analyst");
    const ravi = await readyStudent(app, [], "data-analyst");
    await asha.agent.post("/api/path/plan").send({});
    await asha.agent.put("/api/path/tasks/excel").send(LINK).expect(200);
    await ravi.agent.post("/api/path/plan").send({}).expect(200);
    const userId = (await User.findOne({ email: asha.email }))!._id;
    const before = (await Progress.findOne({ userId }))!.toObject();

    await ravi.agent.post("/api/path/plan").send({ hoursPerWeek: 2, userId }).expect(400);
    await ravi.agent.post(`/api/path/plan?userId=${userId}`).send({ hoursPerWeek: 2 }).expect(200);
    await ravi.agent.delete(`/api/path/tasks/excel?userId=${userId}`).expect(404);
    await ravi.agent.put(`/api/path/tasks/excel?userId=${userId}`).send({ link: "https://example.com/other" }).expect(200);
    expect((await Progress.findOne({ userId }))!.toObject()).toEqual(before);
  });
});
