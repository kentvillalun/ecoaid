import express from "express";
import {
  authenticateBarangay,
  requireRoles,
} from "../middlewares/authMiddleware.js";
import {
  getSmsHistory,
  previewSms,
  sendSmsNotice,
} from "../controllers/sms.controller.js";

const router = express.Router();
const SENDERS = requireRoles(["CAPTAIN", "SECRETARY", "SK"]);

router.get("/preview", authenticateBarangay, SENDERS, previewSms);
router.post("/send", authenticateBarangay, SENDERS, sendSmsNotice);
router.get("/history", authenticateBarangay, SENDERS, getSmsHistory);

export default router;
