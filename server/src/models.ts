import { Schema, model, type InferSchemaType, type HydratedDocument } from "mongoose";

const userSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
}, { timestamps: true });

const sessionSchema = new Schema({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});

// Everything a student does lives here, one document per user, always looked up by the session's user id.
const progressSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  startedWith: { type: String, enum: ["resume", "scratch"] },
  aboutDone: { type: Boolean, default: false },
  answers: {
    type: new Schema({ year: String, experience: String, interest: String, hoursPerWeek: Number }, { _id: false }),
  },
  hoursPerWeek: { type: Number },
  roleId: { type: String },
  // Skills are kept separately from the role, so changing role never loses them.
  skills: {
    type: [new Schema({ skillId: { type: String, required: true }, status: { type: String, enum: ["learning", "proven"], required: true }, source: { type: String, enum: ["resume"], required: true } }, { _id: false })],
    default: [],
  },
  // Finished tasks are separate from both the plan and the resume skills, so editing either never removes them.
  finished: {
    type: [new Schema({ skillId: { type: String, required: true }, link: { type: String, required: true } }, { _id: false })],
    default: [],
  },
  plan: {
    type: new Schema({
      hoursPerWeek: { type: Number, required: true },
      items: { type: [new Schema({ skillId: String, startWeek: Number, endWeek: Number, neededFor: String }, { _id: false })], default: [] },
    }, { _id: false }),
  },
  // Roles whose stage 5 has opened. Once opened it stays open.
  readyRoles: { type: [String], default: [] },
  postingDay: { type: String },
  postingCount: { type: Number, default: 0 },
}, { timestamps: true });

// Shared by all students. addedBy is used only to let someone delete their own posting, and is never sent out.
const postingSchema = new Schema({
  roleId: { type: String, required: true },
  title: { type: String, required: true },
  company: { type: String, required: true },
  link: { type: String },
  text: { type: String, required: true },
  textHash: { type: String, required: true },
  skills: { type: [String], required: true },
  addedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });
postingSchema.index({ roleId: 1, textHash: 1 }, { unique: true });

export type ProgressDoc = HydratedDocument<InferSchemaType<typeof progressSchema>>;
export const User = model("User", userSchema);
export const Session = model("Session", sessionSchema);
export const Progress = model("Progress", progressSchema);
export const Posting = model("Posting", postingSchema);
