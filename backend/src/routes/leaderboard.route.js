import express from "express"
import { authenticateBarangay, authenticateResident, requireRoles } from "../middlewares/authMiddleware.js"
import { createAward, deleteAward, getAwards, getLeaderboardStats, getResidentAwards, getResidentLeaderboardStats, setAwardWinner, undoAwardWinner, updateAward } from "../controllers/leaderboard.controller.js"

const router = express.Router()

router.get("/", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "SK", "TREASURER"]), getLeaderboardStats)
router.get("/residents", authenticateResident, requireRoles(["RESIDENT"]), getResidentLeaderboardStats)

router.get("/awards", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "SK", "TREASURER"]), getAwards)
router.get("/awards/residents", authenticateResident, requireRoles(["RESIDENT"]), getResidentAwards)
router.post("/awards", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY"]), createAward)
router.patch("/awards/:id", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY"]), updateAward)
router.delete("/awards/:id", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY"]), deleteAward)
router.put("/awards/:id/winner", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY"]), setAwardWinner)
router.delete("/awards/:id/winner", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY"]), undoAwardWinner)

export default router;
