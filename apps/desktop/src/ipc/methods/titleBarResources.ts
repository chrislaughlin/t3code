import type { DesktopElectronAggregate } from "@t3tools/contracts";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";

import * as ElectronWindow from "../../electron/ElectronWindow.ts";
import * as DesktopTelemetryPublisher from "../../telemetry/DesktopTelemetryPublisher.ts";
import * as DesktopIpc from "../DesktopIpc.ts";
import {
  GET_TITLE_BAR_RESOURCE_STATS_CHANNEL,
  SET_TITLE_BAR_RESOURCE_STATS_DEMAND_CHANNEL,
  TITLE_BAR_RESOURCE_STATS_CHANNEL,
} from "../channels.ts";

const TitleBarDemand = Schema.Struct({
  enabled: Schema.Boolean,
});

const TitleBarResourceStatsPayload = Schema.Struct({
  sampledAtUnixMs: Schema.Number,
  electronAggregate: Schema.Struct({
    cpuPercent: Schema.Number,
    workingSetBytes: Schema.Number,
    processCount: Schema.Number,
  }),
});

export const installTitleBarResources = Effect.fn("desktop.ipc.installTitleBarResources")(
  function* () {
    const ipc = yield* DesktopIpc.DesktopIpc;
    const publisher = yield* DesktopTelemetryPublisher.DesktopTelemetryPublisher;
    const electronWindow = yield* ElectronWindow.ElectronWindow;

    yield* ipc.handle(
      DesktopIpc.makeIpcMethod({
        channel: GET_TITLE_BAR_RESOURCE_STATS_CHANNEL,
        payload: Schema.Void,
        result: Schema.NullOr(TitleBarResourceStatsPayload),
        handler: () =>
          publisher.latest.pipe(
            Effect.map((latest) =>
              Option.match(latest, {
                onNone: () => null,
                onSome: (snapshot) => ({
                  sampledAtUnixMs: snapshot.sampledAtUnixMs,
                  electronAggregate: snapshot.electronAggregate,
                }),
              }),
            ),
          ),
      }),
    );

    yield* ipc.handle(
      DesktopIpc.makeIpcMethod({
        channel: SET_TITLE_BAR_RESOURCE_STATS_DEMAND_CHANNEL,
        payload: TitleBarDemand,
        result: Schema.Void,
        handler: ({ enabled }) => publisher.setTitleBarDemand(enabled),
      }),
    );

    yield* publisher.changes.pipe(
      Stream.map(
        (
          snapshot,
        ): {
          readonly sampledAtUnixMs: number;
          readonly electronAggregate: DesktopElectronAggregate;
        } => ({
          sampledAtUnixMs: snapshot.sampledAtUnixMs,
          electronAggregate: snapshot.electronAggregate,
        }),
      ),
      Stream.runForEach((payload) =>
        electronWindow.sendAll(TITLE_BAR_RESOURCE_STATS_CHANNEL, payload),
      ),
      Effect.forkScoped,
    );
  },
);
