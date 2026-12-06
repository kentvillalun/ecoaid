import express from "express"
import { authenticateBarangay, requireRoles } from "../middlewares/authMiddleware.js"
import { deleteIntake, getIntakeTransactions, recordIntake, updateIntake } from "../controllers/manual-intake.controller.js"


const router = express.Router()

router.post("/", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "SK", "COLLECTOR"]), recordIntake)
router.get("/", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "SK", "COLLECTOR"]), getIntakeTransactions)
router.patch("/:id", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "SK", "COLLECTOR"]), updateIntake)
router.delete("/:id", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "SK", "COLLECTOR"]), deleteIntake)


export default router