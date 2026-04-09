/**
 * Copyrights @ https://github.com/toji/gl-matrix/blob/master/src/mat4.js
 */

import * as glMatrix from "./matrixcommons";

/**
 * Create a function that maps a value to a range
 * @param {Number} inMin Input range minimun value
 * @param {Number} inMax Input range maximun value
 * @param {Number} outMin Output range minimun value
 * @param {Number} outMax Output range maximun value
 * @param {Number} rounded Should the value be rounded to nearest integer
 * @return {(x:number) => number} A function that converts a value
 */
export function CreateRemap(
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
  rounded: boolean = true,
): (x: number) => number {
  /**
   * Remap given value
   * @param {Number} x Input number to be mapped
   * @return {number} mapped value
   */
  return function remap(x: number): number {
    const result = ((x - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin;
    return rounded ? Math.round(result) : result;
  };
}

const degree = Math.PI / 180;

/**
 * Convert Degree To Radian
 *
 * @param {Number} a Angle in Degrees
 */
export function toRadian(a: number) {
  return a * degree;
}

/**
 * Converts an angle from radians to degrees.
 * @param {number} a The angle in radians.
 * @returns {number} The angle in degrees.
 */
export function toDegrees(a: number) {
  return a * (180 / Math.PI);
}

/**
 * Creates a new identity mat4
 *
 * @returns {mat4} a new 4x4 matrix
 */
export function createMat4(): mat4 {
  let out = new glMatrix.ARRAY_TYPE(16);
  if (glMatrix.ARRAY_TYPE != Float32Array) {
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    out[4] = 0;
    out[6] = 0;
    out[7] = 0;
    out[8] = 0;
    out[9] = 0;
    out[11] = 0;
    out[12] = 0;
    out[13] = 0;
    out[14] = 0;
  }
  out[0] = 1;
  out[5] = 1;
  out[10] = 1;
  out[15] = 1;
  return out;
}

/**
 * Generates a perspective projection matrix with the given bounds.
 * Passing null/undefined/no value for far will generate infinite projection matrix.
 *
 * @param {mat4} out mat4 frustum matrix will be written into
 * @param {number} fovy Vertical field of view in radians
 * @param {number} aspect Aspect ratio. typically viewport width/height
 * @param {number} near Near bound of the frustum
 * @param {number} far Far bound of the frustum, can be null or Infinity
 * @returns {mat4} out
 */
export function mat4Perspective(
  out: mat4,
  fovy: number,
  aspect: number,
  near: number,
  far: number,
): mat4 {
  let f = 1.0 / Math.tan(fovy / 2),
    nf;
  out[0] = f / aspect;
  out[1] = 0;
  out[2] = 0;
  out[3] = 0;
  out[4] = 0;
  out[5] = f;
  out[6] = 0;
  out[7] = 0;
  out[8] = 0;
  out[9] = 0;
  out[11] = -1;
  out[12] = 0;
  out[13] = 0;
  out[15] = 0;
  if (far != null && far !== Infinity) {
    nf = 1 / (near - far);
    out[10] = (far + near) * nf;
    out[14] = 2 * far * near * nf;
  } else {
    out[10] = -1;
    out[14] = -2 * near;
  }
  return out;
}

/**
 * Translate a mat4 by the given vector
 *
 * @param {mat4} out the receiving matrix
 * @param {mat4} a the matrix to translate
 * @param {vec3} v vector to translate by
 * @returns {mat4} out
 */
export function mat4Translate(out: mat4, a: mat4, v: vec3): mat4 {
  let x = v[0],
    y = v[1],
    z = v[2];
  let a00, a01, a02, a03;
  let a10, a11, a12, a13;
  let a20, a21, a22, a23;
  if (a === out) {
    out[12] = a[0] * x + a[4] * y + a[8] * z + a[12];
    out[13] = a[1] * x + a[5] * y + a[9] * z + a[13];
    out[14] = a[2] * x + a[6] * y + a[10] * z + a[14];
    out[15] = a[3] * x + a[7] * y + a[11] * z + a[15];
  } else {
    a00 = a[0];
    a01 = a[1];
    a02 = a[2];
    a03 = a[3];
    a10 = a[4];
    a11 = a[5];
    a12 = a[6];
    a13 = a[7];
    a20 = a[8];
    a21 = a[9];
    a22 = a[10];
    a23 = a[11];
    out[0] = a00;
    out[1] = a01;
    out[2] = a02;
    out[3] = a03;
    out[4] = a10;
    out[5] = a11;
    out[6] = a12;
    out[7] = a13;
    out[8] = a20;
    out[9] = a21;
    out[10] = a22;
    out[11] = a23;
    out[12] = a00 * x + a10 * y + a20 * z + a[12];
    out[13] = a01 * x + a11 * y + a21 * z + a[13];
    out[14] = a02 * x + a12 * y + a22 * z + a[14];
    out[15] = a03 * x + a13 * y + a23 * z + a[15];
  }
  return out;
}

/**
 * Rotates a mat4 by the given angle around the given axis
 *
 * @param {mat4} out the receiving matrix
 * @param {mat4} a the matrix to rotate
 * @param {Number} rad the angle to rotate the matrix by
 * @param {vec3} axis the axis to rotate around
 * @returns {mat4} out
 */
export function mat4Rotate(out: mat4, a: mat4, rad: number, axis: vec3): mat4 {
  let x = axis[0],
    y = axis[1],
    z = axis[2];
  let len = Math.hypot(x, y, z);
  let s, c, t;
  let a00, a01, a02, a03;
  let a10, a11, a12, a13;
  let a20, a21, a22, a23;
  let b00, b01, b02;
  let b10, b11, b12;
  let b20, b21, b22;
  if (len < glMatrix.EPSILON) {
    return null;
  }
  len = 1 / len;
  x *= len;
  y *= len;
  z *= len;
  s = Math.sin(rad);
  c = Math.cos(rad);
  t = 1 - c;
  a00 = a[0];
  a01 = a[1];
  a02 = a[2];
  a03 = a[3];
  a10 = a[4];
  a11 = a[5];
  a12 = a[6];
  a13 = a[7];
  a20 = a[8];
  a21 = a[9];
  a22 = a[10];
  a23 = a[11];
  // Construct the elements of the rotation matrix
  b00 = x * x * t + c;
  b01 = y * x * t + z * s;
  b02 = z * x * t - y * s;
  b10 = x * y * t - z * s;
  b11 = y * y * t + c;
  b12 = z * y * t + x * s;
  b20 = x * z * t + y * s;
  b21 = y * z * t - x * s;
  b22 = z * z * t + c;
  // Perform rotation-specific matrix multiplication
  out[0] = a00 * b00 + a10 * b01 + a20 * b02;
  out[1] = a01 * b00 + a11 * b01 + a21 * b02;
  out[2] = a02 * b00 + a12 * b01 + a22 * b02;
  out[3] = a03 * b00 + a13 * b01 + a23 * b02;
  out[4] = a00 * b10 + a10 * b11 + a20 * b12;
  out[5] = a01 * b10 + a11 * b11 + a21 * b12;
  out[6] = a02 * b10 + a12 * b11 + a22 * b12;
  out[7] = a03 * b10 + a13 * b11 + a23 * b12;
  out[8] = a00 * b20 + a10 * b21 + a20 * b22;
  out[9] = a01 * b20 + a11 * b21 + a21 * b22;
  out[10] = a02 * b20 + a12 * b21 + a22 * b22;
  out[11] = a03 * b20 + a13 * b21 + a23 * b22;
  if (a !== out) {
    // If the source and destination differ, copy the unchanged last row
    out[12] = a[12];
    out[13] = a[13];
    out[14] = a[14];
    out[15] = a[15];
  }
  return out;
}

/**
 * Calculates a 4x4 matrix from the given quaternion
 *
 * @param {mat4} out mat4 receiving operation result
 * @param {quat} q Quaternion to create matrix from
 * @returns {mat4} out
 */
export function mat4FromQuat(out: mat4, q: quat): mat4 {
  let x = q[0],
    y = q[1],
    z = q[2],
    w = q[3];
  let x2 = x + x;
  let y2 = y + y;
  let z2 = z + z;
  let xx = x * x2;
  let yx = y * x2;
  let yy = y * y2;
  let zx = z * x2;
  let zy = z * y2;
  let zz = z * z2;
  let wx = w * x2;
  let wy = w * y2;
  let wz = w * z2;
  out[0] = 1 - yy - zz;
  out[1] = yx + wz;
  out[2] = zx - wy;
  out[3] = 0;
  out[4] = yx - wz;
  out[5] = 1 - xx - zz;
  out[6] = zy + wx;
  out[7] = 0;
  out[8] = zx + wy;
  out[9] = zy - wx;
  out[10] = 1 - xx - yy;
  out[11] = 0;
  out[12] = 0;
  out[13] = 0;
  out[14] = 0;
  out[15] = 1;
  return out;
}

/**
 * Multiplies two mat4s
 *
 * @param {mat4} out the receiving matrix
 * @param {mat4} a the first operand
 * @param {mat4} b the second operand
 * @returns {mat4} out
 */
export function mat4Mul(out: mat4, a: mat4, b: mat4): mat4 {
  let a00 = a[0],
    a01 = a[1],
    a02 = a[2],
    a03 = a[3];
  let a10 = a[4],
    a11 = a[5],
    a12 = a[6],
    a13 = a[7];
  let a20 = a[8],
    a21 = a[9],
    a22 = a[10],
    a23 = a[11];
  let a30 = a[12],
    a31 = a[13],
    a32 = a[14],
    a33 = a[15];
  // Cache only the current line of the second matrix
  let b0 = b[0],
    b1 = b[1],
    b2 = b[2],
    b3 = b[3];
  out[0] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
  out[1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
  out[2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
  out[3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
  b0 = b[4];
  b1 = b[5];
  b2 = b[6];
  b3 = b[7];
  out[4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
  out[5] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
  out[6] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
  out[7] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
  b0 = b[8];
  b1 = b[9];
  b2 = b[10];
  b3 = b[11];
  out[8] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
  out[9] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
  out[10] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
  out[11] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
  b0 = b[12];
  b1 = b[13];
  b2 = b[14];
  b3 = b[15];
  out[12] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
  out[13] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
  out[14] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
  out[15] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
  return out;
}

/**
 * Inverts a mat4
 *
 * @param {mat4} out the receiving matrix
 * @param {mat4} a the source matrix
 * @returns {mat4} out
 */
export function mat4Invert(out: mat4, a: mat4): mat4 {
  let a00 = a[0],
    a01 = a[1],
    a02 = a[2],
    a03 = a[3];
  let a10 = a[4],
    a11 = a[5],
    a12 = a[6],
    a13 = a[7];
  let a20 = a[8],
    a21 = a[9],
    a22 = a[10],
    a23 = a[11];
  let a30 = a[12],
    a31 = a[13],
    a32 = a[14],
    a33 = a[15];
  let b00 = a00 * a11 - a01 * a10;
  let b01 = a00 * a12 - a02 * a10;
  let b02 = a00 * a13 - a03 * a10;
  let b03 = a01 * a12 - a02 * a11;
  let b04 = a01 * a13 - a03 * a11;
  let b05 = a02 * a13 - a03 * a12;
  let b06 = a20 * a31 - a21 * a30;
  let b07 = a20 * a32 - a22 * a30;
  let b08 = a20 * a33 - a23 * a30;
  let b09 = a21 * a32 - a22 * a31;
  let b10 = a21 * a33 - a23 * a31;
  let b11 = a22 * a33 - a23 * a32;
  // Calculate the determinant
  let det =
    b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!det) {
    return null;
  }
  det = 1.0 / det;
  out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return out;
}

/**
 * Transpose the values of a mat4
 *
 * @param {mat4} out the receiving matrix
 * @param {mat4} a the source matrix
 * @returns {mat4} out
 */
export function mat4Transpose(out: mat4, a: mat4): mat4 {
  // If we are transposing ourselves we can skip a few steps but have to cache some values
  if (out === a) {
    let a01 = a[1],
      a02 = a[2],
      a03 = a[3];
    let a12 = a[6],
      a13 = a[7];
    let a23 = a[11];
    out[1] = a[4];
    out[2] = a[8];
    out[3] = a[12];
    out[4] = a01;
    out[6] = a[9];
    out[7] = a[13];
    out[8] = a02;
    out[9] = a12;
    out[11] = a[14];
    out[12] = a03;
    out[13] = a13;
    out[14] = a23;
  } else {
    out[0] = a[0];
    out[1] = a[4];
    out[2] = a[8];
    out[3] = a[12];
    out[4] = a[1];
    out[5] = a[5];
    out[6] = a[9];
    out[7] = a[13];
    out[8] = a[2];
    out[9] = a[6];
    out[10] = a[10];
    out[11] = a[14];
    out[12] = a[3];
    out[13] = a[7];
    out[14] = a[11];
    out[15] = a[15];
  }
  return out;
}

/**
 * Convert 3x3 matrix into Quaternion
 *
 * @param {mat3} matrix
 * @return {quat} Quaternion [x, y, z, w]
 */
export function mat3ToQuat(matrix: mat3): quat {
  const m11 = matrix[0];
  const m12 = matrix[1];
  const m13 = matrix[2];
  const m21 = matrix[3];
  const m22 = matrix[4];
  const m23 = matrix[5];
  const m31 = matrix[6];
  const m32 = matrix[7];
  const m33 = matrix[8];

  // Calculating quaternion elements
  const trace = m11 + m22 + m33;
  let qw, qx, qy, qz;

  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1.0);
    qw = 0.25 / s;
    qx = (m32 - m23) * s;
    qy = (m13 - m31) * s;
    qz = (m21 - m12) * s;
  } else if (m11 > m22 && m11 > m33) {
    const s = 2.0 * Math.sqrt(1.0 + m11 - m22 - m33);
    qw = (m32 - m23) / s;
    qx = 0.25 * s;
    qy = (m12 + m21) / s;
    qz = (m13 + m31) / s;
  } else if (m22 > m33) {
    const s = 2.0 * Math.sqrt(1.0 + m22 - m11 - m33);
    qw = (m13 - m31) / s;
    qx = (m12 + m21) / s;
    qy = 0.25 * s;
    qz = (m23 + m32) / s;
  } else {
    const s = 2.0 * Math.sqrt(1.0 + m33 - m11 - m22);
    qw = (m21 - m12) / s;
    qx = (m13 + m31) / s;
    qy = (m23 + m32) / s;
    qz = 0.25 * s;
  }

  return [qx, qy, qz, qw] as quat;
}

/**
 * Create Third Person 3x3 transformation matrix from give theta and phi angle in degree
 *
 * @param {number} _phi
 * @param {number} _theta
 * @return {mat3} Third Person Transformation Matrix 3x3
 */
export function createThirdPersonTransformationMatrix(
  _phi: number,
  _theta: number,
): mat3 {
  const theta = deg2Rad(_theta);
  const phi = deg2Rad(_phi);
  const sinTheta = Math.sin(theta);
  const cosTheta = Math.cos(theta);
  const sinPhi = Math.sin(phi);
  const cosPhi = Math.cos(phi);

  return [
    // First Row
    cosTheta,
    sinPhi * sinTheta,
    cosPhi * sinTheta,
    // Second Row
    0,
    cosPhi,
    -sinPhi,
    // Third Row
    -sinTheta,
    cosTheta * sinPhi,
    cosTheta * cosPhi,
  ];
}

/**
 * Convert degree to radian
 *
 * @param {number} degree
 * @return {number} a radian value of the given degree angle
 */
export function deg2Rad(degree: number): number {
  return degree * (Math.PI / 180);
}

/**
 * Rotate given Points by given Roll Amount in degree
 * then rotate it further by given Pitch Amount in degree
 *
 * @param {[number, number, number]} point
 * @param {number} rollDegrees
 * @param {number} pitchDegrees
 * @return {*}  {[number, number, number]}
 */
export function rotatePointAroundRollPitch(
  point: [number, number, number],
  rollDegrees: number,
  pitchDegrees: number,
): [number, number, number] {
  // Convert degrees to radians
  const rollRadians: number = (rollDegrees * Math.PI) / 180;
  const pitchRadians: number = (pitchDegrees * Math.PI) / 180;

  // Define the original point A
  const A: [number, number, number] = point;

  const R_roll: number[][] = [
    [1, 0, 0],
    [0, Math.cos(rollRadians), -Math.sin(rollRadians)],
    [0, Math.sin(rollRadians), Math.cos(rollRadians)],
  ];

  const R_pitch: number[][] = [
    [Math.cos(pitchRadians), 0, Math.sin(pitchRadians)],
    [0, 1, 0],
    [-Math.sin(pitchRadians), 0, Math.cos(pitchRadians)],
  ];

  // Perform the yaw and pitch rotations
  const A_after_yaw: [number, number, number] = [
    R_roll[0][0] * A[0] + R_roll[0][1] * A[1] + R_roll[0][2] * A[2],
    R_roll[1][0] * A[0] + R_roll[1][1] * A[1] + R_roll[1][2] * A[2],
    R_roll[2][0] * A[0] + R_roll[2][1] * A[1] + R_roll[2][2] * A[2],
  ];

  const A_after_yaw_pitch: [number, number, number] = [
    R_pitch[0][0] * A_after_yaw[0] +
      R_pitch[0][1] * A_after_yaw[1] +
      R_pitch[0][2] * A_after_yaw[2],
    R_pitch[1][0] * A_after_yaw[0] +
      R_pitch[1][1] * A_after_yaw[1] +
      R_pitch[1][2] * A_after_yaw[2],
    R_pitch[2][0] * A_after_yaw[0] +
      R_pitch[2][1] * A_after_yaw[1] +
      R_pitch[2][2] * A_after_yaw[2],
  ];

  return A_after_yaw_pitch;
}

/**
 * Calculate angle between 3 points given.
 * Angle is calculate between line AB & BC
 *
 * @param {[number, number, number]} A
 * @param {[number, number, number]} B
 * @param {[number, number, number]} C
 * @return {*}  {number}
 */
export function calculateAngleBetweenPoints(
  A: [number, number, number],
  B: [number, number, number],
  C: [number, number, number],
): number {
  // Calculate vectors AB and BC
  const AB: [number, number, number] = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
  const BC: [number, number, number] = [C[0] - B[0], C[1] - B[1], C[2] - B[2]];

  // Calculate the dot product of AB and BC
  const dotProduct: number = AB[0] * BC[0] + AB[1] * BC[1] + AB[2] * BC[2];

  // Calculate the magnitudes of AB and BC
  const magnitudeAB: number = Math.sqrt(
    AB[0] * AB[0] + AB[1] * AB[1] + AB[2] * AB[2],
  );
  const magnitudeBC: number = Math.sqrt(
    BC[0] * BC[0] + BC[1] * BC[1] + BC[2] * BC[2],
  );

  // Calculate the cosine of the angle θ
  const cosTheta: number = dotProduct / (magnitudeAB * magnitudeBC);

  // Calculate the angle θ in radians
  const thetaRadians: number = Math.acos(cosTheta);

  // Convert the angle to degrees
  const thetaDegrees: number = (thetaRadians * 180) / Math.PI;

  return thetaDegrees;
}

/**
 * Calculation Inclination Value based on roll and pitch give
 *
 * @param {number} rollDegrees
 * @param {number} pitchDegrees
 * @return {*}  {number}
 */
export function calculateIncline(
  rollDegrees: number,
  pitchDegrees: number,
): number {
  const axis_z_point: [number, number, number] = [0, 0, 1];
  const o_point: [number, number, number] = [0, 0, 0];
  const new_point: [number, number, number] = rotatePoint(
    axis_z_point,
    rollDegrees,
    pitchDegrees,
  );
  return 180 - calculateAngleBetweenPoints(axis_z_point, o_point, new_point);
}

export function rotatePoint(
  point: [number, number, number],
  roll: number,
  pitch: number,
): [number, number, number] {
  // Calculate the combined rotation matrix
  const [x, y, z] = point;
  const rollRadians: number = (roll * Math.PI) / 180;
  const pitchRadians: number = (pitch * Math.PI) / 180;

  const R_roll: number[][] = [
    [1, 0, 0],
    [0, Math.cos(rollRadians), -Math.sin(rollRadians)],
    [0, Math.sin(rollRadians), Math.cos(rollRadians)],
  ];

  const R_pitch: number[][] = [
    [Math.cos(pitchRadians), 0, Math.sin(pitchRadians)],
    [0, 1, 0],
    [-Math.sin(pitchRadians), 0, Math.cos(pitchRadians)],
  ];

  const R_combined: number[][] = multiplyMatrices(R_pitch, R_roll);

  // Apply the combined rotation matrix to the point
  const pointVector: number[] = [x, y, z];
  const rotatedPointVector: number[] = multiplyMatrixVector(
    R_combined,
    pointVector,
  );

  const [x_new, y_new, z_new] = rotatedPointVector;

  return [x_new, y_new, z_new];
}

/**
 * Multiply Matrices Vector To Create Compound Rotation
 *
 * @param {number[][]} a
 * @param {number[][]} b
 * @return {*}  {number[][]}
 */
export function multiplyMatrices(a: number[][], b: number[][]): number[][] {
  const result: number[][] = [];

  for (let i = 0; i < a.length; i++) {
    result[i] = [];
    for (let j = 0; j < b[0].length; j++) {
      let sum = 0;
      for (let k = 0; k < a[0].length; k++) {
        sum += a[i][k] * b[k][j];
      }
      result[i][j] = sum;
    }
  }

  return result;
}

/**
 * Multiply Matrices and Vector
 *
 * @param {number[][]} m
 * @param {number[]} v
 * @return {*}  {number[]}
 */
export function multiplyMatrixVector(m: number[][], v: number[]): number[] {
  const result: number[] = [];

  for (let i = 0; i < m.length; i++) {
    let sum = 0;
    for (let j = 0; j < v.length; j++) {
      sum += m[i][j] * v[j];
    }
    result[i] = sum;
  }

  return result;
}

/**
 * Calculates the dot product of two 3D vectors.
 * @param a The first 3D vector.
 * @param b The second 3D vector.
 * @returns The dot product as a scalar number.
 */
export function dotProduct(
  a: [number, number, number],
  b: [number, number, number],
): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/**
 * Calculates the magnitude (length) of a 3D vector.
 * @param v The 3D vector.
 * @returns The magnitude of the vector.
 */
export function magnitude(v: [number, number, number]): number {
  return Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2);
}

/**
 * Calculates the angle between two 3D vectors using the dot product formula.
 * @param a The first 3D vector.
 * @param b The second 3D vector.
 * @returns The angle between the vectors in radians.
 */
export function angleBetweenTwoVectors(
  a: [number, number, number],
  b: [number, number, number],
): number {
  const dot = dotProduct(a, b);
  const magA = magnitude(a);
  const magB = magnitude(b);

  // If either vector has a magnitude of 0, the concept of an angle is undefined.
  // We can return 0 as a safe default.
  if (magA === 0 || magB === 0) {
    return 0;
  }

  // Clamp the value to the [-1, 1] range to avoid floating point inaccuracies
  // that could cause Math.acos to return NaN.
  const cosTheta = Math.max(-1, Math.min(1, dot / (magA * magB)));

  // The angle is the arc cosine of the calculated value.
  return Math.acos(cosTheta); // Result is in radians
}
