import assert from "node:assert/strict"
import test from "node:test"
import { once } from "node:events"

process.env.CLIENT_ORIGINS = "http://localhost:5173"
const { app } = await import("../index.js")

test("health endpoint is available and rejects unapproved browser origins", async () => {
    const server = app.listen(0)
    await once(server, "listening")

    try {
        const address = server.address()
        const baseUrl = `http://127.0.0.1:${address.port}`

        const healthResponse = await fetch(`${baseUrl}/api/health`, {
            headers: { origin: "http://localhost:5173" },
        })
        assert.equal(healthResponse.status, 200)
        assert.equal(healthResponse.headers.get("access-control-allow-origin"), "http://localhost:5173")

        const viteFallbackResponse = await fetch(`${baseUrl}/api/health`, {
            headers: { origin: "http://127.0.0.1:5174" },
        })
        assert.equal(viteFallbackResponse.status, 200)
        assert.equal(viteFallbackResponse.headers.get("access-control-allow-origin"), "http://127.0.0.1:5174")

        const rejectedResponse = await fetch(`${baseUrl}/api/health`, {
            headers: { origin: "https://untrusted.example" },
        })
        assert.equal(rejectedResponse.status, 403)

        const spaResponse = await fetch(`${baseUrl}/pricing`)
        assert.equal(spaResponse.status, 200)
        assert.match(await spaResponse.text(), /InterviewIQ\.AI/)

        const unknownApiResponse = await fetch(`${baseUrl}/api/not-a-route`)
        assert.equal(unknownApiResponse.status, 404)
        assert.match(unknownApiResponse.headers.get("content-type"), /application\/json/)
    } finally {
        server.close()
        await once(server, "close")
    }
})
