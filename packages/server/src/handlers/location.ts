import { Location } from "@opencode-ai/core/location"
import { PluginSupervisor } from "@opencode-ai/core/plugin/supervisor"
import { ServiceUnavailableError } from "@opencode-ai/protocol/errors"
import { Effect } from "effect"
import { HttpApiBuilder } from "effect/unstable/httpapi"
import { Api } from "../api"

export const LocationHandler = HttpApiBuilder.group(Api, "server.location", (handlers) =>
  handlers
    .handle(
      "location.get",
      Effect.fn(function* () {
        return info(yield* Location.Service)
      }),
    )
    .handle(
      "location.wait",
      Effect.fn(function* () {
        const plugins = yield* PluginSupervisor.Service
        yield* plugins.flush.pipe(
          Effect.timeoutOrElse({
            duration: "5 seconds",
            orElse: () =>
              Effect.fail(
                new ServiceUnavailableError({
                  message: "Location catalog initialization timed out",
                  service: "location.catalog",
                }),
              ),
          }),
        )
        return info(yield* Location.Service)
      }),
    ),
)

function info(location: Location.Interface) {
  return new Location.Info({
    directory: location.directory,
    workspaceID: location.workspaceID,
    project: location.project,
  })
}
