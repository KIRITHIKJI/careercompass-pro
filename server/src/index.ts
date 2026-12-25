import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";

let uri = process.env.MONGODB_URI;
if (!uri) {
  if (process.env.NODE_ENV === "production") throw new Error("MONGODB_URI is required in production.");
  const { MongoMemoryServer } = await import("mongodb-memory-server");
  uri = (await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } })).getUri();
  console.log("No MONGODB_URI set: using a temporary database. Data is lost when the server stops.");
}
await mongoose.connect(uri);
await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
const port = Number(process.env.PORT ?? 4000);
createApp().listen(port, () => console.log(`API ready on http://localhost:${port}`));
