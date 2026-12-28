import mongoose from "mongoose"
import Payment from "../models/payment.model.js"
import User from "../models/user.model.js"
import getRazorpayClient from "../services/razorpay.service.js"
import { paidPlans, verifyRazorpaySignature } from "../services/paymentSecurity.js"

export const createOrder = async (req, res) => {
    try {
        const plan = paidPlans[req.body?.planId]
        if (!plan) {
            return res.status(400).json({ message: "Choose a valid paid plan." })
        }

        const order = await getRazorpayClient().orders.create({
            amount: plan.amount * 100,
            currency: "INR",
            receipt: `interviewiq_${Date.now()}`,
        })

        await Payment.create({
            userId: req.userId,
            planId: req.body.planId,
            amount: plan.amount,
            credits: plan.credits,
            razorpayOrderId: order.id,
            status: "created",
        })

        return res.status(201).json({
            id: order.id,
            amount: order.amount,
            currency: order.currency,
        })
    } catch (error) {
        console.error("Payment order creation failed:", error.message)
        return res.status(502).json({ message: "Unable to create a payment order." })
    }
}

export const verifyPayment = async (req, res) => {
    try {
        const {
            razorpay_order_id: orderId,
            razorpay_payment_id: paymentId,
            razorpay_signature: signature,
        } = req.body || {}

        if (
            typeof orderId !== "string" ||
            typeof paymentId !== "string" ||
            typeof signature !== "string" ||
            !/^[a-f0-9]{64}$/i.test(signature)
        ) {
            return res.status(400).json({ message: "Invalid payment verification data." })
        }

        const payment = await Payment.findOne({ razorpayOrderId: orderId, userId: req.userId })
        if (!payment) {
            return res.status(404).json({ message: "Payment order not found." })
        }

        if (!verifyRazorpaySignature(orderId, paymentId, signature, process.env.RAZORPAY_KEY_SECRET)) {
            return res.status(400).json({ message: "Invalid payment signature." })
        }

        const session = await mongoose.startSession()
        let result
        try {
            await session.withTransaction(async () => {
                const markedPaid = await Payment.findOneAndUpdate(
                    { _id: payment._id, userId: req.userId, status: "created" },
                    { $set: { status: "paid", razorpayPaymentId: paymentId } },
                    { new: true, session },
                )

                if (!markedPaid) {
                    const currentPayment = await Payment.findById(payment._id).session(session)
                    const currentUser = currentPayment?.status === "paid"
                        ? await User.findById(payment.userId).select("name email credits").session(session)
                        : null
                    result = currentUser
                        ? { status: 200, body: { success: true, message: "Payment already processed.", user: currentUser } }
                        : { status: 409, body: { message: "This payment is already being processed." } }
                    return
                }

                const user = await User.findByIdAndUpdate(
                    markedPaid.userId,
                    { $inc: { credits: markedPaid.credits } },
                    { new: true, select: "name email credits", session },
                )
                if (!user) {
                    throw new Error("Payment account not found.")
                }

                result = {
                    status: 200,
                    body: { success: true, message: "Payment verified and credits added.", user },
                }
            })
        } finally {
            await session.endSession()
        }

        return res.status(result.status).json(result.body)
    } catch (error) {
        console.error("Payment verification failed:", error.message)
        return res.status(500).json({ message: "Unable to verify this payment." })
    }
}
