import express from 'express'
import { authenticateBarangay, authenticateResident, requireRoles } from "../middlewares/authMiddleware.js"
import { addRewardItem, deleteRelease, getRewardItems, getRewardReleases, getRewardSummary, releaseReward, searchResident, updateRewardItem, deleteRewardItem } from '../controllers/reward-inventory.controller.js'

const router = express.Router()

router.get("/", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "TREASURER", "SK"]), getRewardItems )
router.post("/", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "TREASURER", "SK"]), addRewardItem )
router.post("/release", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "TREASURER", "SK"]), releaseReward )
router.get("/release", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "TREASURER", "SK"]), getRewardReleases )
router.get("/summary", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "TREASURER", "SK"]), getRewardSummary )
router.get("/residents/search", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "TREASURER", "SK"]), searchResident )
router.delete("/release/:id", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "TREASURER", "SK"]), deleteRelease )
router.patch("/:id", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "TREASURER", "SK"]), updateRewardItem )
router.delete("/:id", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY", "TREASURER", "SK"]), deleteRewardItem )

export default router;