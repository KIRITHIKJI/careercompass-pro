import { describe, expect, it } from "vitest";
import { newStudent, useDatabase } from "./helpers.js";
import { makeDocx, makePdf } from "./makeFiles.js";

useDatabase();
const RESUME = "Asha Example. Skills: ReactJS, JavaScript, Git and MongoDB. Built an expense tracker.";
const SCRATCH = { year: "2", experience: "none", interest: "visual", hoursPerWeek: 6 };
const ids = (list: { id: string }[]) => list.map((s) => s.id);
const states = (body: { stages: { state: string }[] }) => body.stages.map((s) => s.state);

describe("I have a resume", () => {
  it.each([["cv.pdf", makePdf(RESUME)], ["cv.docx", makeDocx(RESUME)]])("reads %s, then saves only confirmed skills", async (name, file) => {
    const { agent } = await newStudent();
    const up = await agent.post("/api/path/resume").attach("resume", file, name).expect(200);
    expect(ids(up.body.found)).toEqual(["javascript", "react", "mongodb", "git"]);
    expect((await agent.get("/api/path")).body.skills).toEqual([]);

    const done = await agent.put("/api/path/about/resume").send({ skillIds: ["react", "git"], hoursPerWeek: 5 }).expect(200);
    expect(ids(done.body.skills)).toEqual(["react", "git"]);
    expect(done.body.skills[0]).toMatchObject({ status: "learning", source: "resume" });
    expect(done.body.currentStage).toBe(2);
  });

  it.each([
    ["scan.pdf", makePdf(""), 422, "no_text"],
    ["broken.pdf", Buffer.from("%PDF-1.4 rubbish"), 422, "broken_file"],
    ["broken.docx", Buffer.from("PK\x03\x04 rubbish"), 422, "broken_file"],
    ["old.doc", Buffer.from("d0cf11e0a1b11ae1", "hex"), 415, "old_word"],
    ["photo.png", Buffer.from("not a resume"), 415, "wrong_type"],
    ["huge.pdf", Buffer.alloc(5 * 1024 * 1024 + 1), 413, "bad_upload"],
  ])("explains the problem with %s", async (name, file, status, code) => {
    const { agent } = await newStudent();
    const res = await agent.post("/api/path/resume").attach("resume", file, name);
    expect([res.status, res.body.error.code]).toEqual([status, code]);
  });

  it("refuses skills outside the approved list", async () => {
    const { agent } = await newStudent();
    await agent.put("/api/path/about/resume").send({ skillIds: ["telepathy"], hoursPerWeek: 5 }).expect(400);
  });
});

describe("I'm starting from scratch", () => {
  it("suggests up to 3 roles with reasons, then only 3 skills to learn", async () => {
    const { agent } = await newStudent();
    const res = await agent.put("/api/path/about/scratch").send(SCRATCH).expect(200);
    expect(res.body.currentStage).toBe(2);
    expect(res.body.suggestions[0].roleId).toBe("frontend");
    expect(res.body.suggestions.length).toBeLessThanOrEqual(3);
    for (const s of res.body.suggestions) expect(s.reason).not.toBe("");
    const role = await agent.put("/api/path/role").send({ roleId: "frontend" }).expect(200);
    expect(ids(role.body.nextSkills)).toEqual(["html", "css", "javascript"]);
  });

  it("refuses unfinished answers", async () => {
    const { agent } = await newStudent();
    await agent.put("/api/path/about/scratch").send({ year: "2" }).expect(400);
    expect((await agent.get("/api/path")).body.currentStage).toBe(1);
  });
});

describe("stage locking", () => {
  it("opens one stage at a time and says what opens the rest", async () => {
    const { agent } = await newStudent();
    const start = await agent.get("/api/path");
    expect(states(start.body)).toEqual(["open", "locked", "locked", "locked", "locked"]);
    for (const s of start.body.stages.slice(1)) expect(s.note).not.toBe("");

    const early = await agent.put("/api/path/role").send({ roleId: "backend" }).expect(403);
    expect(early.body.error.code).toBe("stage_locked");

    const two = await agent.put("/api/path/about/scratch").send(SCRATCH);
    expect(states(two.body)).toEqual(["done", "open", "locked", "locked", "locked"]);
    const three = await agent.put("/api/path/role").send({ roleId: "backend" });
    expect(states(three.body)).toEqual(["done", "done", "open", "locked", "locked"]);
  });

  it("ignores a stage sent by the browser", async () => {
    const { agent } = await newStudent();
    await agent.put("/api/path/about/scratch").send({ ...SCRATCH, currentStage: 5 }).expect(400);
  });

  it("keeps skills and answers when the role or stage 1 is changed", async () => {
    const { agent } = await newStudent();
    await agent.put("/api/path/about/resume").send({ skillIds: ["react", "git"], hoursPerWeek: 5 });
    await agent.put("/api/path/role").send({ roleId: "frontend" });
    const changed = await agent.put("/api/path/role").send({ roleId: "data-analyst" }).expect(200);
    expect(ids(changed.body.skills)).toEqual(["react", "git"]);
    expect(changed.body.currentStage).toBe(3);

    const edited = await agent.put("/api/path/about/scratch").send(SCRATCH).expect(200);
    expect(ids(edited.body.skills)).toEqual(["react", "git"]);
    expect(edited.body.role.id).toBe("data-analyst");
    expect(edited.body.currentStage).toBe(3);
  });
});
