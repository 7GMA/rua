import { type CommandRecord, commandRecordSchema } from "hebbian-rua";
import { describe, expect, it } from "vitest";
import { describeCommandOutcome } from "../src/command-outcome.js";

function finishedMove(
  outcome: string,
  detail: string | null,
  jointErrors: number[] | null,
): CommandRecord {
  return commandRecordSchema.parse({
    command_id: "move",
    label: "move_to_joints",
    accepted_unix_nano: "0",
    checkpoints: [],
    trace_context: null,
    command: {
      kind: "move",
      destination_joints: [0.1],
      joint_speed: 1,
      synchronized_move_id: null,
      destination_position: null,
      destination_quaternion: null,
      path_limited: null,
      pose_limited: null,
    },
    phase: {
      kind: "finished",
      completion: {
        finished_unix_nano: "1000000000",
        outcome,
        detail,
        gripper: null,
      },
      achieved: {
        joints: [0.07],
        sampled_at: 1,
        joint_errors_radians: jointErrors,
        joint_error_radians: null,
        orientation: null,
        orientation_error_radians: null,
        position: null,
        position_error_meters: null,
        quaternion: null,
      },
    },
  });
}

describe("manual command outcomes", () => {
  it("shows a small measured miss as approximate, with its maximum error", () => {
    expect(
      describeCommandOutcome(
        finishedMove(
          "stopped_short",
          "Stopped short",
          [0.007, 0.008, 0.043, 0.006, 0.009],
        ),
      ),
    ).toBe(
      "Last: move_to_joints reached approximately — maximum joint error 2.5°",
    );
  });

  it("shows a small pose miss as approximate", () => {
    expect(
      describeCommandOutcome({
        ...finishedMove("stopped_short", "Stopped short", [0.043]),
        label: "move_to_pose",
      }),
    ).toBe(
      "Last: move_to_pose reached approximately — maximum joint error 2.5°",
    );
  });

  it("keeps a timeout and a trip even when the measured miss is small", () => {
    expect(
      describeCommandOutcome(
        finishedMove("timed_out", "Move deadline passed", [0.043]),
      ),
    ).toBe("Last: move_to_joints timed out — Move deadline passed");
    expect(
      describeCommandOutcome(
        finishedMove("tripped", "Loop deadline missed", [0.043]),
      ),
    ).toBe("Last: move_to_joints tripped — Loop deadline missed");
  });

  it("keeps a larger or unknown miss as stopped short", () => {
    for (const errors of [[0.061], null, []]) {
      expect(
        describeCommandOutcome(
          finishedMove("stopped_short", "Stopped short", errors),
        ),
      ).toBe("Last: move_to_joints stopped short — Stopped short");
    }
  });

  it("stays quiet after a completed move", () => {
    expect(
      describeCommandOutcome(finishedMove("completed", null, [0.007])),
    ).toBeNull();
  });
});
