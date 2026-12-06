import express from "express"
import { authenticateBarangay, requireRoles } from "../middlewares/authMiddleware.js"
import { deleteStockOut, getStockSummary, getTransactionLogs, recordStockOut, updateStockOut } from "../controllers/mrf-inventory.controller.js"


const router = express.Router()

router.get("/", authenticateBarangay, requireRoles(['CAPTAIN', 'SK', 'COLLECTOR', 'SECRETARY']), getStockSummary )
router.get("/transaction-logs", authenticateBarangay, requireRoles(['CAPTAIN', 'SK', 'COLLECTOR', 'SECRETARY']), getTransactionLogs)
router.post("/transaction-logs/out", authenticateBarangay, requireRoles(['CAPTAIN', 'SK', 'COLLECTOR', 'SECRETARY']), recordStockOut)
router.patch("/transaction-logs/out/:id", authenticateBarangay, requireRoles(['CAPTAIN', 'SK', 'COLLECTOR', 'SECRETARY']), updateStockOut)
router.delete("/transaction-logs/out/:id", authenticateBarangay, requireRoles(['CAPTAIN', 'SK', 'COLLECTOR', 'SECRETARY']), deleteStockOut)

export default router