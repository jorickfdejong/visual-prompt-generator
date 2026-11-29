const HISTORY_MS = 4000;
const FRESH_MS = 200;

export function createPoseHistory(doll) {
  const frames = [];
  const joints = Object.values(doll.joints);
  return {
    record(time, valid) {
      const pose = valid ? {
        position: doll.root.position.clone(),
        rotation: doll.root.quaternion.clone(),
        scale: doll.root.scale.clone(),
        joints: joints.map((joint) => ({
          joint, position: joint.position.clone(), rotation: joint.quaternion.clone(),
        })),
      } : null;
      frames.push({ time, pose });
      while (frames.length && time - frames[0].time > HISTORY_MS) frames.shift();
    },
    at(time) {
      // The latest frame at or before the command is the one still on screen.
      const frame = frames.findLast((sample) => sample.time <= time);
      return frame && time - frame.time <= FRESH_MS ? frame.pose : null;
    },
  };
}

export function applyCapturedPose(doll, pose) {
  doll.root.position.copy(pose.position);
  doll.root.quaternion.copy(pose.rotation);
  doll.root.scale.copy(pose.scale);
  for (const { joint, position, rotation } of pose.joints) {
    joint.position.copy(position);
    joint.quaternion.copy(rotation);
  }
  doll.root.updateWorldMatrix(true, true);
}
