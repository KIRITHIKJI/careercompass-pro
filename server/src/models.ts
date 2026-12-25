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
  roleId: { type: String },
  // Skills are kept separately from the role, so changing role never loses them.
  skills: {
    type: [new Schema({ skillId: { type: String, required: true }, status: { type: String, enum: ["learning", "proven"], required: true }, source: { type: String, enum: ["resume"], required: true } }, { _id: false })],
    default: [],
  },
}, { timestamps: true });

export type ProgressDoc = HydratedDocument<InferSchemaType<typeof progressSchema>>;
export const User = model("User", userSchema);
export const Session = model("Session", sessionSchema);
export const Progress = model("Progress", progressSchema);
