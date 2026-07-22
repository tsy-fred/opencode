import { expect } from "bun:test"
import { Effect } from "effect"
import { HttpServer } from "effect/unstable/http"
import path from "node:path"
import { it } from "../../core/test/lib/effect"
import { ServerProcess } from "../src/process"

it.live("keeps catalog snapshots non-blocking and waits for initial plugin settlement explicitly", () =>
  Effect.gen(function* () {
    const server = yield* ServerProcess.start<never, never>({
      hostname: "127.0.0.1",
      port: 0,
      password: "secret",
      app: { version: "test-version" },
      database: { path: ":memory:" },
      models: { fetch: false },
      config: {
        content: JSON.stringify({ plugins: [path.join(import.meta.dir, "fixture/slow-plugin.ts")] }),
      },
      fs: { filewatcher: false },
    })
    const base = HttpServer.formatAddress(server.address)
    const request = (pathname: string, method = "GET") =>
      fetch(new URL(pathname, base), {
        method,
        headers: { authorization: `Basic ${btoa("opencode:secret")}` },
      })

    const snapshot = yield* Effect.promise(() => request("/api/model"))
    expect(snapshot.status).toBe(200)

    let settled = false
    const waiting = request("/api/location/wait", "POST").then((response) => {
      settled = true
      return response
    })
    yield* Effect.sleep("50 millis")
    expect(settled).toBe(false)

    const response = yield* Effect.promise(() => waiting)
    expect(response.status).toBe(200)
    expect(yield* Effect.promise(() => response.json())).toMatchObject({ directory: process.cwd() })
  }),
)
