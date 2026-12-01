import { Router } from "express";
import * as c from "../controllers/notificaciones.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";

const router = Router();

router.get("/mias", requireAuth, c.mias); // cualquier usuario con sesión: ve lo que le corresponde
router.get("/", requireRole("administrador"), c.listar);
router.post("/", requireRole("administrador"), c.crear);
router.delete("/:id", requireRole("administrador"), c.eliminar);

export default router;
