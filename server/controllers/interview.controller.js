import mongoose from "mongoose"
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs"
import { askAi } from "../services/openRouter.service.js"
import User from "../models/user.model.js"
import Interview from "../models/interview.model.js"

const MAX_RESUME_CHARS = 20000
const MAX_ANSWER_CHARS = 5000

const parseAiJson = (content) => {
    const json = content.trim().replace(/^```(?:json)?\s*|\s*```$/gi, "")
    return JSON.parse(json)
}

const loadOwnedInterview = async (id, userId) => {
    if (!mongoose.isValidObjectId(id)) {
        return { invalidId: true }
    }

    return Interview.findOne({ _id: id, userId })
}

const buildReport = (interview) => {
    const questions = interview.questions
    const average = (field) => questions.length
        ? questions.reduce((total, question) => total + (question[field] || 0), 0) / questions.length
        : 0

    return {
        finalScore: Number((interview.finalScore || 0).toFixed(1)),
        confidence: Number(average("confidence").toFixed(1)),
        communication: Number(average("communication").toFixed(1)),
        correctness: Number(average("correctness").toFixed(1)),
        questionWiseScore: questions,
    }
}

export const analyzeResume = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: "Choose a PDF resume to analyze." })
    }

    if (req.file.buffer.subarray(0, 5).toString() !== "%PDF-") {
        return res.status(400).json({ message: "The uploaded file is not a valid PDF." })
    }

    let pdf
    try {
        pdf = await pdfjsLib.getDocument({ data: new Uint8Array(req.file.buffer) }).promise
        if (pdf.numPages > 20) {
            return res.status(413).json({ message: "Resume must contain 20 pages or fewer." })
        }

        const pageTexts = []
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
            const page = await pdf.getPage(pageNum)
            const content = await page.getTextContent()
            pageTexts.push(content.items.map((item) => item.str).join(" "))
        }

        const resumeText = pageTexts.join(" ").replace(/\s+/g, " ").trim().slice(0, MAX_RESUME_CHARS)
        if (!resumeText) {
            return res.status(400).json({ message: "No readable text was found in the PDF." })
        }

        const result = parseAiJson(await askAi([
            {
                role: "system",
                content: `Extract structured data from the resume and return only JSON with this shape:
{"role":"string","experience":"string","projects":["string"],"skills":["string"]}`,
            },
            { role: "user", content: resumeText },
        ]))

        return res.json({
            role: typeof result.role === "string" ? result.role.slice(0, 120) : "",
            experience: typeof result.experience === "string" ? result.experience.slice(0, 80) : "",
            projects: Array.isArray(result.projects) ? result.projects.filter((item) => typeof item === "string").slice(0, 20) : [],
            skills: Array.isArray(result.skills) ? result.skills.filter((item) => typeof item === "string").slice(0, 20) : [],
            resumeText,
        })
    } catch (error) {
        console.error("Resume analysis failed:", error.message)
        return res.status(502).json({ message: "Resume analysis failed. Please try again." })
    } finally {
        await pdf?.destroy()
    }
}

export const generateQuestion = async (req, res) => {
    try {
        const { role, experience, mode } = req.body || {}
        if (
            typeof role !== "string" || !role.trim() || role.trim().length > 120 ||
            typeof experience !== "string" || !experience.trim() || experience.trim().length > 80 ||
            !["HR", "Technical"].includes(mode)
        ) {
            return res.status(400).json({ message: "Provide a role, experience, and valid interview mode." })
        }

        const normalizedRole = role.trim()
        const normalizedExperience = experience.trim()
        const projects = Array.isArray(req.body.projects)
            ? req.body.projects.filter((item) => typeof item === "string").slice(0, 20).map((item) => item.slice(0, 200))
            : []
        const skills = Array.isArray(req.body.skills)
            ? req.body.skills.filter((item) => typeof item === "string").slice(0, 20).map((item) => item.slice(0, 100))
            : []
        const resumeText = typeof req.body.resumeText === "string"
            ? req.body.resumeText.trim().slice(0, MAX_RESUME_CHARS)
            : ""

        const user = await User.findById(req.userId)
        if (!user) {
            return res.status(404).json({ message: "User not found." })
        }
        if (user.credits < 50) {
            return res.status(400).json({ message: "Not enough credits. At least 50 are required." })
        }

        const aiResponse = await askAi([
            {
                role: "system",
                content: `You are a professional human interviewer. Generate exactly five distinct, practical questions for the candidate. Return one question per line and no numbering or explanations. Use a simple conversational tone. Tailor questions to the role, experience, mode, projects, skills, and resume. Increase difficulty from easy to hard.`,
            },
            {
                role: "user",
                content: JSON.stringify({
                    role: normalizedRole,
                    experience: normalizedExperience,
                    mode,
                    projects,
                    skills,
                    resumeText: resumeText || "None",
                }),
            },
        ])

        const questions = aiResponse
            .split(/\r?\n/)
            .map((question) => question.trim().replace(/^\s*(?:\d+[.)]|[-*])\s*/, ""))
            .filter(Boolean)
            .slice(0, 5)
        if (questions.length !== 5) {
            return res.status(502).json({ message: "The interview service did not return five questions. Please try again." })
        }

        const updatedUser = await User.findOneAndUpdate(
            { _id: user._id, credits: { $gte: 50 } },
            { $inc: { credits: -50 } },
            { new: true },
        )
        if (!updatedUser) {
            return res.status(400).json({ message: "Not enough credits. At least 50 are required." })
        }

        try {
            const interview = await Interview.create({
                userId: user._id,
                role: normalizedRole,
                experience: normalizedExperience,
                mode,
                resumeText,
                questions: questions.map((question, index) => ({
                    question,
                    difficulty: ["easy", "easy", "medium", "medium", "hard"][index],
                    timeLimit: [60, 60, 90, 90, 120][index],
                })),
            })

            return res.json({
                interviewId: interview._id,
                creditsLeft: updatedUser.credits,
                userName: updatedUser.name,
                questions: interview.questions,
            })
        } catch (error) {
            await User.updateOne({ _id: user._id }, { $inc: { credits: 50 } })
            throw error
        }
    } catch (error) {
        console.error("Question generation failed:", error.message)
        return res.status(502).json({ message: "Unable to generate an interview right now." })
    }
}

export const submitAnswer = async (req, res) => {
    try {
        const { interviewId, questionIndex, answer, timeTaken } = req.body || {}
        const interview = await loadOwnedInterview(interviewId, req.userId)
        if (interview?.invalidId) {
            return res.status(400).json({ message: "Invalid interview ID." })
        }
        if (!interview) {
            return res.status(404).json({ message: "Interview not found." })
        }
        if (interview.status === "completed") {
            return res.status(409).json({ message: "This interview is already completed." })
        }
        if (!Number.isInteger(questionIndex) || questionIndex < 0 || questionIndex >= interview.questions.length) {
            return res.status(400).json({ message: "Invalid question index." })
        }
        if (typeof answer !== "string" || answer.length > MAX_ANSWER_CHARS) {
            return res.status(400).json({ message: "Answer must be text with at most 5,000 characters." })
        }
        const question = interview.questions[questionIndex]
        if (question.feedback) {
            return res.status(409).json({ message: "This question has already been submitted." })
        }
        if (!Number.isFinite(timeTaken) || timeTaken < 0 || timeTaken > question.timeLimit + 1) {
            return res.status(400).json({ message: "Invalid answer time." })
        }

        const normalizedAnswer = answer.trim()
        if (!normalizedAnswer) {
            question.score = 0
            question.feedback = "You did not submit an answer."
            question.answer = ""
            await interview.save()
            return res.json({ feedback: question.feedback })
        }

        if (timeTaken > question.timeLimit) {
            question.score = 0
            question.feedback = "Time limit exceeded. Answer not evaluated."
            question.answer = normalizedAnswer
            await interview.save()
            return res.json({ feedback: question.feedback })
        }

        const evaluation = parseAiJson(await askAi([
            {
                role: "system",
                content: `Evaluate the candidate's answer fairly. Score confidence, communication, and correctness from 0 to 10. Return only valid JSON with numeric "confidence", "communication", "correctness", "finalScore" and a 10-to-15-word professional "feedback".`,
            },
            {
                role: "user",
                content: JSON.stringify({ question: question.question, answer: normalizedAnswer }),
            },
        ]))
        const scores = ["confidence", "communication", "correctness"]
        if (
            scores.some((key) => !Number.isFinite(evaluation[key]) || evaluation[key] < 0 || evaluation[key] > 10) ||
            typeof evaluation.feedback !== "string" || !evaluation.feedback.trim()
        ) {
            return res.status(502).json({ message: "The evaluation service returned an invalid result." })
        }

        question.answer = normalizedAnswer
        question.confidence = evaluation.confidence
        question.communication = evaluation.communication
        question.correctness = evaluation.correctness
        question.score = Math.round(scores.reduce((total, key) => total + evaluation[key], 0) / scores.length)
        question.feedback = evaluation.feedback.trim().slice(0, 500)
        await interview.save()

        return res.status(200).json({ feedback: question.feedback })
    } catch (error) {
        console.error("Answer submission failed:", error.message)
        return res.status(502).json({ message: "Unable to evaluate this answer right now." })
    }
}

export const finishInterview = async (req, res) => {
    try {
        const interview = await loadOwnedInterview(req.body?.interviewId, req.userId)
        if (interview?.invalidId) {
            return res.status(400).json({ message: "Invalid interview ID." })
        }
        if (!interview) {
            return res.status(404).json({ message: "Interview not found." })
        }
        if (interview.status !== "completed") {
            if (interview.questions.some((question) => !question.feedback)) {
                return res.status(409).json({ message: "Submit each interview answer before finishing." })
            }

            const finalScore = interview.questions.length
                ? interview.questions.reduce((total, question) => total + (question.score || 0), 0) / interview.questions.length
                : 0
            interview.finalScore = finalScore
            interview.status = "completed"
            await interview.save()
        }

        return res.status(200).json(buildReport(interview))
    } catch (error) {
        console.error("Interview completion failed:", error.message)
        return res.status(500).json({ message: "Unable to finish this interview." })
    }
}

export const getMyInterviews = async (req, res) => {
    try {
        const interviews = await Interview.find({ userId: req.userId })
            .sort({ createdAt: -1 })
            .limit(100)
            .select("role experience mode finalScore status createdAt")

        return res.status(200).json(interviews)
    } catch (error) {
        console.error("Interview history lookup failed:", error.message)
        return res.status(500).json({ message: "Unable to load interview history." })
    }
}

export const getInterviewReport = async (req, res) => {
    try {
        const interview = await loadOwnedInterview(req.params.id, req.userId)
        if (interview?.invalidId) {
            return res.status(400).json({ message: "Invalid interview ID." })
        }
        if (!interview) {
            return res.status(404).json({ message: "Interview not found." })
        }

        return res.status(200).json(buildReport(interview))
    } catch (error) {
        console.error("Interview report lookup failed:", error.message)
        return res.status(500).json({ message: "Unable to load this report." })
    }
}
