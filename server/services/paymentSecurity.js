import crypto from "crypto"

export const paidPlans = Object.freeze({
    basic: Object.freeze({ amount: 100, credits: 150 }),
    pro: Object.freeze({ amount: 500, credits: 650 }),
})

export const verifyRazorpaySignature = (orderId, paymentId, signature, secret) => {
    if (
        typeof orderId !== "string" ||
        typeof paymentId !== "string" ||
        typeof signature !== "string" ||
        typeof secret !== "string" ||
        !secret ||
        !/^[a-f0-9]{64}$/i.test(signature)
    ) {
        return false
    }

    const expected = crypto
        .createHmac("sha256", secret)
        .update(`${orderId}|${paymentId}`)
        .digest()
    const received = Buffer.from(signature, "hex")

    return expected.length === received.length && crypto.timingSafeEqual(expected, received)
}
