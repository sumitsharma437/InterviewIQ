import express from "express"
import { demoAuth, googleAuth, logOut } from "../controllers/auth.controller.js"
import { authRateLimit } from "../middlewares/rateLimit.js"

const authRouter = express.Router()


authRouter.post("/google", authRateLimit, googleAuth)
authRouter.post("/demo", authRateLimit, demoAuth)
authRouter.post("/logout", logOut)


export default authRouter