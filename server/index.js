import "dotenv/config"
import path from "path"
import { fileURLToPath } from "url"
import express from "express"
import cookieParser from "cookie-parser"
import cors from "cors"
import helmet from "helmet"
import authRouter from "./routes/auth.route.js"
import userRouter from "./routes/user.route.js"
import interviewRouter from "./routes/interview.route.js"
import paymentRouter from "./routes/payment.route.js"
import connectDb from "./config/connectDb.js"
import { apiRateLimit } from "./middlewares/rateLimit.js"

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const isDevelopment = process.env.NODE_ENV !== "production"
const allowedOrigins = (process.env.CLIENT_ORIGINS ||
    (isDevelopment ? "http://localhost:5173" : ""))
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)

if (process.env.NODE_ENV === "production" && allowedOrigins.length === 0) {
    throw new Error("CLIENT_ORIGINS must contain the deployed frontend origin in production.")
}

const isAllowedOrigin = (origin) => allowedOrigins.includes(origin) ||
    (isDevelopment && /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin))

export const app = express()

app.disable("x-powered-by")
app.use(helmet({
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    contentSecurityPolicy: {
        directives: {
            ...helmet.contentSecurityPolicy.getDefaultDirectives(),
            "connect-src": [
                "'self'",
                "https://checkout.razorpay.com",
                "https://api.razorpay.com",
                "https://identitytoolkit.googleapis.com",
                "https://securetoken.googleapis.com",
            ],
            "frame-src": [
                "'self'",
                "https://api.razorpay.com",
                "https://checkout.razorpay.com",
                "https://accounts.google.com",
                ...(process.env.FIREBASE_PROJECT_ID
                    ? [`https://${process.env.FIREBASE_PROJECT_ID}.firebaseapp.com`, `https://${process.env.FIREBASE_PROJECT_ID}.web.app`]
                    : []),
            ],
            "script-src": ["'self'", "https://checkout.razorpay.com"],
        },
    },
}))
app.use((req, res, next) => {
    const origin = req.get("origin")
    if (origin && !isAllowedOrigin(origin)) {
        return res.status(403).json({ message: "Origin is not allowed." })
    }
    return next()
})
app.use(cors({
    origin: (origin, callback) => callback(null, !origin || isAllowedOrigin(origin)),
    credentials: true,
}))
app.use(express.json({ limit: "32kb" }))
app.use(cookieParser())
app.use("/api", apiRateLimit)

app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" })
})

app.use("/api/auth", authRouter)
app.use("/api/user", userRouter)
app.use("/api/interview", interviewRouter)
app.use("/api/payment", paymentRouter)

const distPath = path.join(dirname, "../client/dist")
app.use(express.static(distPath, { index: false }))
app.get("/{*splat}", (req, res, next) => {
    if (/^\/api(?:\/|$)/.test(req.path)) {
        return next()
    }
    return res.sendFile(path.join(distPath, "index.html"), (error) => {
        if (error) {
            next(error)
        }
    })
})

app.use((req, res) => {
    res.status(404).json({ message: "Not found." })
})

app.use((error, _req, res, _next) => {
    if (error?.type === "entity.too.large") {
        return res.status(413).json({ message: "Request body is too large." })
    }
    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
        return res.status(400).json({ message: "Request body must be valid JSON." })
    }
    if (error?.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ message: "Resume exceeds the 5 MB upload limit." })
    }
    if (error?.message === "Only PDF resumes are supported.") {
        return res.status(400).json({ message: error.message })
    }

    console.error("Request failed:", error?.message || "Unknown error")
    return res.status(500).json({ message: "An unexpected server error occurred." })
})

const startServer = async () => {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
        throw new Error("JWT_SECRET must be configured with at least 32 characters.")
    }
    await connectDb()
    const port = Number(process.env.PORT) || 8000
    app.listen(port, () => {
        console.log(`Server listening on port ${port}`)
    })
}

if (process.argv[1] && path.resolve(process.argv[1]) === filename) {
    startServer().catch((error) => {
        console.error("Server startup failed:", error.message)
        process.exitCode = 1
    })
}
