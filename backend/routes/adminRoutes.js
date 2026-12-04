const express = require("express");
const { getAllUsers, updateUserRole } = require("../controllers/adminController");
const { authMiddleware, adminMiddleware } = require("../controllers/authController");

const router = express.Router();

router.use(authMiddleware, adminMiddleware);

router.get("/users", getAllUsers);
router.patch("/users/:id/role", updateUserRole);

module.exports = router;