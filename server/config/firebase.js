import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"

let firebaseAuth

const getFirebaseAuth = () => {
    if (firebaseAuth) {
        return firebaseAuth
    }

    const projectId = process.env.FIREBASE_PROJECT_ID
    if (!projectId) {
        throw new Error("FIREBASE_PROJECT_ID is not configured.")
    }

    let credential = applicationDefault()
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        credential = cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON))
    }

    const app = getApps()[0] || initializeApp({ credential, projectId })
    firebaseAuth = getAuth(app)
    return firebaseAuth
}

export const verifyGoogleIdToken = async (idToken) => {
    if (typeof idToken !== "string" || !idToken.trim()) {
        return null
    }

    const decodedToken = await getFirebaseAuth().verifyIdToken(idToken)
    if (
        decodedToken.firebase?.sign_in_provider !== "google.com" ||
        decodedToken.email_verified !== true ||
        !decodedToken.email
    ) {
        return null
    }

    return {
        firebaseUid: decodedToken.uid,
        email: decodedToken.email.trim().toLowerCase(),
        name: typeof decodedToken.name === "string" ? decodedToken.name.trim() : "",
    }
}
