import { Router } from "express";
import * as c from "../controllers/residuos.controller.js";
import { requireRole } from "../middlewares/auth.js";

const router = Router();

router.get("/", requireRole("funcionario", "administrador"), c.listar);
router.post("/", requireRole("funcionario", "administrador"), c.crear);
router.delete("/:id", requireRole("funcionario", "administrador"), c.eliminar);

export default router;
