/**
 * Copyrights @ https://github.com/toji/gl-matrix/blob/master/src/types.d.ts
 * Matrix Types used in WebGL
 */
declare type mat4 = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

declare type vec3 = [number, number, number];

declare type mat3 = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

declare type quat = [number, number, number, number];

/**
 * WebGL Types used in system
 */
declare type WebGLProgramInfo = {
  program: WebGLProgram;
  attribLocations: {
    vertexPosition: number;
    vertexNormal: number;
    textureCoord: number;
    vertexColor: number;
  };
  uniformLocations: {
    projectionMatrix: WebGLUniformLocation | null;
    modelViewMatrix: WebGLUniformLocation | null;
    normalMatrix: WebGLUniformLocation | null;
    uSampler: WebGLUniformLocation | null;
  };
};

declare type WebGLBufferPackage = {
  position: WebGLBuffer;
  normal: WebGLBuffer;
  textureCoord: WebGLBuffer;
  indices: WebGLBuffer;
  color: WebGLBufferPackage;
};

declare type ProjectSurfaceParam = {
  base_width: number;
  base_height: number;
  scale: number;
  depth: number;
};

declare type TPSHorizonPosition =
  | "CENTER"
  | "BOTTOMLEFT"
  | "BOTTOMRIGHT"
  | "TOPCENTER"
  | "TOPCAMERA";
