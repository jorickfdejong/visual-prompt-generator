import * as THREE from 'three';

const SIDE = [
  ['L', 11, 13, 15, 19, 23, 25, 27, 31],
  ['R', 12, 14, 16, 20, 24, 26, 28, 32],
];
const DOWN = new THREE.Vector3(0, -1, 0);
const UP = new THREE.Vector3(0, 1, 0);
const FORWARD = new THREE.Vector3(0, 0, 1);
const NEUTRAL = new THREE.Quaternion();
const REQUIRED = ['pelvis', 'spine', 'chest', 'neck', 'head',
  ...SIDE.flatMap(([side]) => ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'].map((name) => name + side))];

export function canTrackBody(doll) {
  return doll?.type === 'mannequin' && REQUIRED.every((name) => doll.joints?.[name]?.isObject3D);
}

export function visibleLandmark(point) {
  return !!point && (point.visibility ?? 1) >= 0.55;
}

export function createBodyPose(doll) {
  const { root, joints } = doll;
  const rootRotation = new THREE.Quaternion();
  const relative = new THREE.Quaternion();
  const target = new THREE.Quaternion();
  const matrix = new THREE.Matrix4();
  let previousTime = null;
  const midpoint = (a, b) => a && b ? a.clone().lerp(b, 0.5) : null;
  const direction = (a, b) => a && b ? b.clone().sub(a) : null;
  const usable = (v) => v && v.lengthSq() > 1e-6;

  function orient(name, right, up, weight) {
    if (!usable(right) || !usable(up)) return;
    const x = right.normalize();
    const z = new THREE.Vector3().crossVectors(x, up);
    if (!usable(z)) return;
    z.normalize();
    const y = new THREE.Vector3().crossVectors(z, x);
    target.setFromRotationMatrix(matrix.makeBasis(x, y, z));
    const joint = joints[name];
    joint.parent.getWorldQuaternion(relative).invert().multiply(rootRotation);
    joint.quaternion.slerp(relative.multiply(target), weight);
  }

  function aim(name, from, to, axis, weight) {
    const vector = direction(from, to);
    if (!usable(vector)) return;
    const joint = joints[name];
    joint.parent.getWorldQuaternion(relative).invert().multiply(rootRotation);
    target.setFromUnitVectors(axis, vector.normalize().applyQuaternion(relative));
    joint.quaternion.slerp(target, weight);
  }

  return (landmarks, time) => {
    // MediaPipe image axes point down and away. The doll stands along +Y and faces +Z.
    const points = landmarks?.map((p) => visibleLandmark(p) && [p.x, p.y, p.z].every(Number.isFinite)
      ? new THREE.Vector3(p.x, -p.y, -p.z) : null);
    const shoulders = midpoint(points?.[11], points?.[12]);
    const hips = midpoint(points?.[23], points?.[24]);
    const up = direction(hips, shoulders);
    if (!usable(up)) return false;

    const elapsed = previousTime === null ? 40 : Math.min(time - previousTime, 60);
    previousTime = time;
    const weight = 1 - Math.exp(-Math.max(elapsed, 0) / 95);
    root.getWorldQuaternion(rootRotation);
    orient('pelvis', direction(points[24], points[23]), up, weight);
    joints.spine.quaternion.slerp(NEUTRAL, weight);
    orient('chest', direction(points[12], points[11]), up, weight);

    const ears = midpoint(points[7], points[8]);
    aim('neck', shoulders, ears, UP, weight);
    const headRight = direction(points[8], points[7]);
    const headForward = direction(ears, points[0]);
    if (usable(headRight) && usable(headForward)) {
      orient('head', headRight, headForward.cross(headRight), weight);
    }

    for (const [side, shoulder, elbow, wrist, finger, hip, knee, ankle, toe] of SIDE) {
      aim('shoulder' + side, points[shoulder], points[elbow], DOWN, weight);
      aim('elbow' + side, points[elbow], points[wrist], DOWN, weight);
      aim('wrist' + side, points[wrist], points[finger], DOWN, weight);
      aim('hip' + side, points[hip], points[knee], DOWN, weight);
      aim('knee' + side, points[knee], points[ankle], DOWN, weight);
      aim('ankle' + side, points[ankle], points[toe], FORWARD, weight);
    }
    return true;
  };
}
