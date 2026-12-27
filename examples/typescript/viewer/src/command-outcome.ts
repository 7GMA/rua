import { type CommandRecord, commandResult } from "hebbian-rua";
import { formatMotionDetail, radiansToDegrees } from "./shared/measurements.js";

// CONSTRAINT: This presentation threshold is for the manual viewer only; the server's
// result and its settling and safety limits remain unchanged.
const APPROXIMATE_JOINT_ERROR_RADIANS = 0.06;

const REPORTED_OUTCOMES = [
  "failed",
  "faulted",
  "tripped",
  "stopped_short",
  "timed_out",
  "interrupted",
];

/** Describes the last command when its outcome needs attention, otherwise returns null. */
export function describeCommandOutcome(command: CommandRecord): string | null {
  const jointErrors =
    command.phase.kind === "finished"
      ? command.phase.achieved?.joint_errors_radians
      : undefined;
  const completion = commandResult(command);
  const approximatelyReached =
    completion?.outcome === "stopped_short" &&
    ["move_to_joints", "move_to_pose"].includes(command.label) &&
    jointErrors != null &&
    jointErrors.length > 0 &&
    jointErrors.every(
      (error) =>
        Number.isFinite(error) &&
        Math.abs(error) <= APPROXIMATE_JOINT_ERROR_RADIANS,
    );
  if (approximatelyReached) {
    const maximumError = Math.max(...jointErrors.map(Math.abs));
    return `Last: ${command.label} reached approximately — maximum joint error ${radiansToDegrees(maximumError).toFixed(1)}°`;
  }
  if (!completion || !REPORTED_OUTCOMES.includes(completion.outcome)) {
    return null;
  }
  return `Last: ${command.label} ${completion.outcome.replaceAll("_", " ")}${completion.detail ? ` — ${formatMotionDetail(completion.detail)}` : ""}`;
}
