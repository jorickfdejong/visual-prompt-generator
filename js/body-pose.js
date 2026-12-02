import * as THREE from 'three';

// Each doll side uses the opposite side of the person in the camera.
const SIDE = [
  ['L', 12, 14, 16, 20, 18, 24, 26, 28, 30, 32],
  ['R', 11, 13, 15, 19, 17, 23, 25, 27, 29, 31],
];
export const BODY_LANDMARKS = new Set([0, 7, 8, 21, 22, ...SIDE.flatMap(([, ...ids]) => ids)]);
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
  return !!point && Math.min(point.visibility ?? 1, point.presence ?? 1) >= 0.55;
}

export function createBodyPose(doll) {
  const { root, joints } = doll;
  const rootRotation = new THREE.Quaternion();
  const relative = new THREE.Quaternion();
  const target = new THREE.Quaternion();
  const currentAxis = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  let previousTime = null;
  let elapsed = 0;
  const midpoint = (a, b) => a && b ? a.clone().lerp(b, 0.5) : null;
  const direction = (a, b) => a && b ? b.clone().sub(a) : null;
  const usable = (v) => v && v.lengthSq() > 1e-6;

  function smooth(joint, rotation) {
    const delta = joint.quaternion.angleTo(rotation);
    // Damp small fluctuations and catch up faster when the user changes pose.
    const timeConstant = THREE.MathUtils.lerp(120, 50, Math.min(delta / 0.65, 1));
    joint.quaternion.slerp(rotation, 1 - Math.exp(-elapsed / timeConstant));
  }

  function orient(name, right, up) {
    if (!usable(right) || !usable(up)) return false;
    const y = up.normalize();
    const z = new THREE.Vector3().crossVectors(right.normalize(), y);
    // Nearly parallel landmarks cannot reliably describe a rotation.
    if (z.lengthSq() < 0.09) return false;
    z.normalize();
    const x = new THREE.Vector3().crossVectors(y, z);
    target.setFromRotationMatrix(matrix.makeBasis(x, y, z));
    const joint = joints[name];
    joint.parent.getWorldQuaternion(relative).invert().multiply(rootRotation);
    smooth(joint, relative.multiply(target));
    return true;
  }

  function aimDirection(name, vector, axis) {
    if (!usable(vector)) return false;
    const joint = joints[name];
    joint.parent.getWorldQuaternion(relative).invert().multiply(rootRotation);
    // Update the limb's direction without inventing a new twist each frame.
    currentAxis.copy(axis).applyQuaternion(joint.quaternion);
    const goal = vector.clone().normalize().applyQuaternion(relative);
    target.setFromUnitVectors(currentAxis, goal).multiply(joint.quaternion);
    smooth(joint, target);
    return true;
  }

  const aim = (name, from, to, axis) => aimDirection(name, direction(from, to), axis);

  return (landmarks, time) => {
    // Flip X for the mirror. Convert camera down and away to doll down and back.
    const points = landmarks?.map((p, index) =>
      BODY_LANDMARKS.has(index) && visibleLandmark(p) && [p.x, p.y, p.z].every(Number.isFinite)
        ? new THREE.Vector3(-p.x, -p.y, -p.z) : null);
    const shoulders = midpoint(points?.[11], points?.[12]);
    if (!shoulders) return false;
    const hips = midpoint(points?.[23], points?.[24]);
    const up = direction(hips, shoulders);

    elapsed = previousTime === null ? 40 : THREE.MathUtils.clamp(time - previousTime, 0, 80);
    previousTime = time;
    root.getWorldQuaternion(rootRotation);
    if (usable(up)) orient('pelvis', direction(points[23], points[24]), up);
    smooth(joints.spine, NEUTRAL);
    orient('chest', direction(points[11], points[12]), usable(up) ? up : UP.clone());

    const ears = midpoint(points[7], points[8]);
    aim('neck', shoulders, ears, UP);
    const headRight = direction(points[7], points[8]);
    const headForward = direction(ears, points[0]);
    if (usable(headRight) && usable(headForward)) {
      orient('head', headRight, headForward.cross(headRight));
    }

    for (const [side, shoulder, elbow, wrist, index, pinky, hip, knee, ankle, heel, toe] of SIDE) {
      aim('shoulder' + side, points[shoulder], points[elbow], DOWN);
      aim('elbow' + side, points[elbow], points[wrist], DOWN);
      const hand = midpoint(points[index], points[pinky]) ?? points[index] ?? points[pinky];
      const acrossHand = side === 'L' ? direction(points[index], points[pinky]) : direction(points[pinky], points[index]);
      const palmKnown = acrossHand && acrossHand.lengthSq() >= 0.0004
        && orient('wrist' + side, acrossHand, direction(hand, points[wrist]));
      if (!palmKnown) aim('wrist' + side, points[wrist], hand, DOWN);
      // Keep the last leg and foot rotations when the ankle leaves the frame.
      if (points[ankle]) {
        aim('hip' + side, points[hip], points[knee], DOWN);
        aim('knee' + side, points[knee], points[ankle], DOWN);
        aim('ankle' + side, points[heel] ?? points[ankle], points[toe], FORWARD);
      }
    }
    return true;
  };
}
