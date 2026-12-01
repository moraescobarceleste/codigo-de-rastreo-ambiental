import { Router } from "express";
import * as c from "../controllers/novedades.controller.js";
import { requireRole } from "../middlewares/auth.js";

const router = Router();

router.get("/", requireRole("conductor", "funcionario", "administrador"), c.listar);
router.post("/", requireRole("conductor"), c.crear);
router.patch("/:id/estado", requireRole("funcionario", "administrador"), c.cambiarEstado);

export default router;
