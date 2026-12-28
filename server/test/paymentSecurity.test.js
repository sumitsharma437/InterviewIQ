import assert from "node:assert/strict"
import test from "node:test"
import crypto from "node:crypto"
import { paidPlans, verifyRazorpaySignature } from "../services/paymentSecurity.js"

test("paid plan amounts and credits are fixed server-side", () => {
    assert.deepEqual(paidPlans.basic, { amount: 100, credits: 150 })
    assert.deepEqual(paidPlans.pro, { amount: 500, credits: 650 })
    assert.equal(paidPlans.free, undefined)
})

test("payment signature verifier accepts a correct signature and rejects tampering", () => {
    const orderId = "order_test"
    const paymentId = "payment_test"
    const secret = "razorpay-secret"
    const signature = crypto
        .createHmac("sha256", secret)
        .update(`${orderId}|${paymentId}`)
        .digest("hex")
    const tamperedSignature = `${signature[0] === "0" ? "1" : "0"}${signature.slice(1)}`

    assert.equal(verifyRazorpaySignature(orderId, paymentId, signature, secret), true)
    assert.equal(verifyRazorpaySignature(orderId, paymentId, tamperedSignature, secret), false)
    assert.equal(verifyRazorpaySignature(orderId, paymentId, signature, ""), false)
})
