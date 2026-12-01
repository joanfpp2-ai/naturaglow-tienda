const { Router } = require("express");
const controller = require("../controllers/auth.controller");
const { conSesion } = require("../middlewares/auth");

const router = Router();

router.post("/login", controller.login);
router.get("/yo", conSesion, controller.yo);

module.exports = router;
