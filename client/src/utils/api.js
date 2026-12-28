export { ServerUrl } from "../config"

export const isSignedOut = (error) => error?.response?.status === 401
