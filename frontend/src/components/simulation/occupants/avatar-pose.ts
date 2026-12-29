// The glTF was authored in metres and aligned to the workstation dimensions.
export const AVATAR_PATH = "/models/occupants/aeris-resident.glb";
export const AVATAR_JOINTS = [
  "body",
  "head",
  "smile",
  "eye-1",
  "eye1",
  "phone",
  "arm-1",
  "arm1",
  "elbow-1",
  "elbow1",
  "leg-1",
  "leg1",
  "knee-1",
  "knee1",
] as const;

export const RESIDENT_POSE = {
  seatHeight: 0.485,
  bodyDrop: 0.343,
  thigh: -1.4,
  knee: 1.34,
  shoulder: -0.97,
  elbow: -0.6,
  cadence: 5.9,
} as const;
