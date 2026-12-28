import genToken from "../config/token.js"
import { verifyGoogleIdToken } from "../config/firebase.js"
import User from "../models/user.model.js"

const cookieOptions = () => {
    const sameSite = process.env.COOKIE_SAME_SITE?.toLowerCase() || "lax"
    if (!["strict", "lax", "none"].includes(sameSite)) {
        throw new Error("COOKIE_SAME_SITE must be strict, lax, or none.")
    }
    const secure = process.env.NODE_ENV === "production" || sameSite === "none"

    return {
        httpOnly: true,
        secure,
        sameSite,
        path: "/",
        maxAge: 7 * 24 * 60 * 60 * 1000,
    }
}

const issueSession = async (user, res) => {
    const token = genToken(user._id)
    res.cookie("token", token, cookieOptions())
    return res.status(200).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        credits: user.credits,
    })
}

export const googleAuth = async (req, res) => {
    try {
        const identity = await verifyGoogleIdToken(req.body?.idToken)
        if (!identity) {
            return res.status(401).json({ message: "A verified Google sign-in is required." })
        }

        let user = await User.findOne({
            $or: [{ firebaseUid: identity.firebaseUid }, { email: identity.email }],
        })

        if (!user) {
            user = await User.create({
                firebaseUid: identity.firebaseUid,
                name: identity.name || identity.email.split("@")[0],
                email: identity.email,
            })
        } else if (!user.firebaseUid) {
            user.firebaseUid = identity.firebaseUid
            if (identity.name) {
                user.name = identity.name
            }
            await user.save()
        } else if (user.firebaseUid !== identity.firebaseUid) {
            return res.status(409).json({ message: "This account is linked to another identity." })
        }

        return issueSession(user, res)
    } catch (error) {
        console.error("Google authentication failed:", error.message)
        return res.status(401).json({ message: "Unable to verify Google sign-in." })
    }
}

export const demoAuth = async (_req, res) => {
    if (process.env.NODE_ENV === "production" || process.env.DEMO_AUTH_ENABLED !== "true") {
        return res.status(404).json({ message: "Demo sign-in is disabled." })
    }

    try {
        const email = "demo-candidate@interviewiq.invalid"
        let user = await User.findOne({ email })
        if (!user) {
            user = await User.create({ name: "Demo Candidate", email })
        }
        return issueSession(user, res)
    } catch (error) {
        console.error("Demo authentication failed:", error.message)
        return res.status(500).json({ message: "Unable to start a demo session." })
    }
}

export const logOut = (_req, res) => {
    const { maxAge: _maxAge, ...clearOptions } = cookieOptions()
    res.clearCookie("token", clearOptions)
    return res.status(200).json({ message: "Logged out." })
}
