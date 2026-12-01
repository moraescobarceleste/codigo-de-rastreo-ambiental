import { Router } from "express";
import * as c from "../controllers/usuarios.controller.js";
import { requireRole } from "../middlewares/auth.js";

const router = Router();

router.get("/", requireRole("administrador"), c.listar);
router.delete("/:id", requireRole("administrador"), c.eliminar);

export default router;
