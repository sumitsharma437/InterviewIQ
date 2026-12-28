import jwt from "jsonwebtoken"


const isAuth = async (req,res,next) => {
    try {
        const bearerToken = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
        const token = req.cookies?.token || bearerToken

        if(!token){
            return res.status(401).json({ message: "Authentication required." })
        }

        if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
            return res.status(503).json({ message: "Authentication is not configured." })
        }

        const verifyToken = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"],
        })
        if (typeof verifyToken === "string" || !verifyToken.userId) {
            return res.status(401).json({ message: "Invalid authentication token." })
        }

        req.userId = verifyToken.userId
        return next()
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
            return res.status(401).json({ message: "Invalid or expired authentication token." })
        }
        return next(error)
    }
}

export default isAuth