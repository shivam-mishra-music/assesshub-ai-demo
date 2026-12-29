import { Router } from "express";
import { z } from "zod";
import * as demo from "../controllers/demo.js";
import { body, session } from "../middleware/validate.js";
import { requirementSchema } from "../services/requirement.js";

const extractBody = z.object({ text: z.string().trim().min(3, "Write a little more.").max(2000, "Keep this under 2,000 characters.") });
const requirementBody = requirementSchema.extend({ confirmedFrontline: z.boolean().default(false) });
const assessmentBody = z.object({ answers: z.record(z.string(), z.string()).default({}), useSample: z.boolean().default(false) });
const questionBody = z.object({ question: z.string().trim().min(3, "Write a little more.").max(500, "Keep this under 500 characters.") });
const handoverBody = z.object({ nextStep: z.enum(["trial", "team", "finish"], "Choose a next step."), note: z.string().trim().max(500).nullish() });

export const api = Router();
api.get("/health", demo.health);
api.get("/config", demo.getConfig);
api.post("/sessions", demo.postSession);
api.get("/sessions/:id", session, demo.getSession);
api.post("/sessions/:id/extract", session, body(extractBody), demo.postExtract);
api.put("/sessions/:id/requirement", session, body(requirementBody), demo.putRequirement);
api.post("/sessions/:id/assessment", session, body(assessmentBody), demo.postAssessment);
api.post("/sessions/:id/questions", session, body(questionBody), demo.postQuestion);
api.post("/sessions/:id/handover", session, body(handoverBody), demo.postHandover);
