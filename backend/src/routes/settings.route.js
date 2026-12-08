import express from "express";
import { authenticateBarangay, authenticateResident, requireRoles } from "../middlewares/authMiddleware.js"
import { addMaterial, deleteMaterial, getMaterialsForSettings, getTheme, retireMaterial, updateLogo, updateTheme } from "../controllers/settings.controller.js";

const router = express.Router()

router.get("/theme/staff", authenticateBarangay, requireRoles(["CAPTAIN", "SK", "SECRETARY", "TREASURER", "COLLECTOR"]), getTheme)
router.get("/theme/resident", authenticateResident, requireRoles(["RESIDENT"]), getTheme)
router.patch("/theme", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY"]), updateTheme)
router.patch("/logo", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY"]), updateLogo)
router.post("/materials", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY"]), addMaterial)
router.get("/materials", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY"]), getMaterialsForSettings)
router.patch("/materials/:id/retire", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY"]), retireMaterial)
router.delete("/materials/:id", authenticateBarangay, requireRoles(["CAPTAIN", "SECRETARY"]), deleteMaterial)

export default router;