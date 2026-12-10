import { createFileRoute } from "@tanstack/react-router";
import { PlaygroundView } from "@/features/playground";

/** Opened from Playground in the rail. */
export const Route = createFileRoute("/_library/playground")({
  staticData: { details: null, sidebar: "rail" },
  component: PlaygroundView,
});
