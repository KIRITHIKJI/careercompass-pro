import express, { type NextFunction, type Request, type Response } from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import multer from "multer";
import { ZodError } from "zod";
import { authRoutes } from "./routes/auth.js";
import { pathRoutes } from "./routes/path.js";
import { HttpError } from "./lib/httpError.js";

export function createApp() {
  const app = express();
  if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
  app.use(helmet());

  // Changes are accepted only from our own website.
  app.use((req, _res, next) => {
    const origin = req.get("origin");
    const allowed = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && origin && origin !== allowed) {
      throw new HttpError(403, "bad_origin", "This request came from another site.");
    }
    next();
  });
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use("/api", (_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });

  app.get("/api/health", (_req, res) => { res.json({ ok: true }); });
  app.use("/api/auth", authRoutes());
  app.use("/api", pathRoutes());
  app.use((_req, _res) => { throw new HttpError(404, "not_found", "Not found."); });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    let status = 500, code = "server_error", message = "Something went wrong on our side. Please try again.";
    if (err instanceof HttpError) ({ status, code, message } = err);
    else if (err instanceof ZodError) { status = 400; code = "invalid"; message = err.issues[0]?.message ?? "Check your answers and try again."; }
    else if (err instanceof multer.MulterError) {
      status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400; code = "bad_upload";
      message = err.code === "LIMIT_FILE_SIZE" ? "This file is larger than 5 MB. Please upload a smaller one." : "We couldn't read that upload. Choose one file and try again.";
    } else if (typeof (err as { status?: unknown }).status === "number" && (err as { status: number }).status < 500) {
      status = (err as { status: number }).status; code = "invalid"; message = "We couldn't read that request.";
    } else console.error(err);
    res.status(status).json({ error: { code, message } });
  });
  return app;
}
