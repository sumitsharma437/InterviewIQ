import assert from "node:assert/strict"
import test from "node:test"
import jwt from "jsonwebtoken"
import isAuth from "../middlewares/isAuth.js"

const secret = "test-secret-with-more-than-thirty-two-characters"

const runMiddleware = async (authorization) => {
    const response = {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code
            return this
        },
        json(body) {
            this.body = body
            return this
        },
    }
    let passed = false
    process.env.JWT_SECRET = secret

    await isAuth(
        { headers: authorization ? { authorization } : {}, cookies: {} },
        response,
        () => { passed = true },
    )
    return { response, passed }
}

test("auth middleware accepts only a valid signed bearer token", async () => {
    const token = jwt.sign({ userId: "user-123" }, secret, { algorithm: "HS256" })
    const { response, passed } = await runMiddleware(`Bearer ${token}`)

    assert.equal(passed, true)
    assert.equal(response.statusCode, 200)
})

test("auth middleware rejects missing and invalid credentials", async () => {
    const missing = await runMiddleware(undefined)
    const invalid = await runMiddleware("Bearer not-a-token")

    assert.equal(missing.response.statusCode, 401)
    assert.equal(invalid.response.statusCode, 401)
    assert.equal(missing.passed, false)
    assert.equal(invalid.passed, false)
})

test("auth middleware rejects expired tokens", async () => {
    const token = jwt.sign({ userId: "user-123" }, secret, {
        algorithm: "HS256",
        expiresIn: -1,
    })
    const { response, passed } = await runMiddleware(`Bearer ${token}`)

    assert.equal(response.statusCode, 401)
    assert.equal(passed, false)
})
