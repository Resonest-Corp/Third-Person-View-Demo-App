/**
 * Create necessary WebGL buffer to project video into 3D surface
 *
 * @param {WebGLRenderingContext} gl
 * @param {ProjectSurfaceParam} position_params
 * @param {TPSHorizonPosition} horizon_position
 * @param {number[]} texture_coord Texture mapping coordinates for projection surface
 * @param {number[]} normal_vectors Normal vectors for projection surface's vertices to reflect light
 * @return {*}  {WebGLBufferPackage}
 */
function InitBuffers(
  gl: WebGLRenderingContext,
  position_params: ProjectSurfaceParam,
  horizon_position: TPSHorizonPosition,
  texture_coord: number[],
  normal_vectors: number[],
): WebGLBufferPackage {
  const positionBuffer = InitPositionBuffer(
    gl,
    position_params,
    horizon_position,
  );

  const textureCoordBuffer = InitTextureBuffer(gl, texture_coord);

  const indexBuffer = InitIndexBuffer(gl);

  const normalBuffer = InitNormalBuffer(gl, normal_vectors);

  const colorBuffer = InitColorBuffer(gl);

  return {
    position: positionBuffer,
    normal: normalBuffer,
    textureCoord: textureCoordBuffer,
    indices: indexBuffer,
    color: colorBuffer,
  } as WebGLBufferPackage;
}

/**
 * Create vertices buffer (projection surface) for video to be projected on
 *
 * @param {WebGLRenderingContext} gl  WebGL rendering object
 * @param {ProjectSurfaceParam} position_params
 * @param {TPSHorizonPosition} horizon_position
 * @return {*}  {WebGLBuffer}
 */
function InitPositionBuffer(
  gl: WebGLRenderingContext,
  position_params: ProjectSurfaceParam,
  horizon_position: TPSHorizonPosition,
): WebGLBuffer {
  // Create a buffer for the square's positions.
  const positionBuffer = gl.createBuffer() as WebGLBuffer;

  // Select the positionBuffer as the one to apply buffer
  // operations to from here out.
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);

  const width = position_params.scale * position_params.base_width;
  const height = position_params.scale * position_params.base_height;

  let positions: number[] = [];

  // Position Order: Bot Right, Bot Left, Top Left, Top Right
  if (horizon_position == "BOTTOMLEFT") {
    positions = [
      position_params.depth,
      -width,
      0,
      position_params.depth,
      0,
      0,
      position_params.depth,
      0,
      height,
      position_params.depth,
      -width,
      height,
    ];
  } else if (horizon_position == "BOTTOMRIGHT") {
    positions = [
      position_params.depth,
      0,
      0,
      position_params.depth,
      width,
      0,
      position_params.depth,
      width,
      height,
      position_params.depth,
      0,
      height,
    ];
  } else if (horizon_position == "TOPCENTER") {
    positions = [
      position_params.depth,
      -width,
      -height * 2,
      position_params.depth,
      width,
      -height * 2,
      position_params.depth,
      width,
      0,
      position_params.depth,
      -width,
      0,
    ];
  } else if (horizon_position == "CENTER") {
    positions = [
      // Video Projection Surface
      position_params.depth,
      -width,
      -height,
      position_params.depth,
      width,
      -height,
      position_params.depth,
      width,
      height,
      position_params.depth,
      -width,
      height,
    ];
  } else if (horizon_position == "TOPCAMERA") {
    positions = [
      height,
      -width,
      position_params.depth,
      height,
      width,
      position_params.depth,
      -height,
      width,
      position_params.depth,
      -height,
      -width,
      position_params.depth,
    ];
  }

  // Now pass the list of positions into WebGL to build the
  // shape. We do this by creating a Float32Array from the
  // JavaScript array, then use it to fill the current buffer.
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

  return positionBuffer;
}

/**
 * Create color buffer for projection surface
 *
 * @param {WebGLRenderingContext} gl
 * @return {*}  {WebGLBuffer}
 */
function InitColorBuffer(gl: WebGLRenderingContext): WebGLBuffer {
  const faceColors = [
    [1.0, 1.0, 1.0, 1.0], // Front face: white
    [1.0, 0.0, 0.0, 1.0], // Back face: red
    [0.0, 1.0, 0.0, 1.0], // Top face: green
    [0.0, 0.0, 1.0, 1.0], // Bottom face: blue
    [1.0, 1.0, 0.0, 1.0], // Right face: yellow
    [1.0, 0.0, 1.0, 1.0], // Left face: purple
  ];

  // Convert the array of colors into a table for all the vertices.

  let colors: number[] = [];

  for (let j = 0; j < faceColors.length; ++j) {
    const c = faceColors[j];
    // Repeat each color four times for the four vertices of the face
    colors = colors.concat(c, c, c, c);
  }

  const colorBuffer = gl.createBuffer() as WebGLBuffer;
  gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);

  return colorBuffer;
}

/**
 * Create indices buffer to tell WebGL how to use vertices buffer
 *
 * @param {WebGLRenderingContext} gl
 * @return {*} WebGLBuffer
 */
function InitIndexBuffer(gl: WebGLRenderingContext): WebGLBuffer {
  const indexBuffer = gl.createBuffer() as WebGLBuffer;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);

  // This array defines each face as two triangles, using the
  // indices into the vertex array to specify each triangle's
  // position.

  const indices = [
    0,
    1,
    2,
    0,
    2,
    3, // front
    4,
    5,
    6,
    4,
    6,
    7, // back
    8,
    9,
    10,
    8,
    10,
    11, // top
    12,
    13,
    14,
    12,
    14,
    15, // bottom
    16,
    17,
    18,
    16,
    18,
    19, // right
    20,
    21,
    22,
    20,
    22,
    23, // left
  ];

  // Now send the element array to GL

  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(indices),
    gl.STATIC_DRAW,
  );

  return indexBuffer;
}

/**
 * Create texture buffer to tell how to project video on the projection surface
 *
 * @param {WebGLRenderingContext} gl
 * @param {number[]} texture_coord Texture mapping coordinates for projection surface
 * @return {*}  {WebGLBuffer}
 */
function InitTextureBuffer(
  gl: WebGLRenderingContext,
  texture_coord: number[],
): WebGLBuffer {
  const textureCoordBuffer = gl.createBuffer() as WebGLBuffer;
  gl.bindBuffer(gl.ARRAY_BUFFER, textureCoordBuffer);

  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(texture_coord),
    gl.STATIC_DRAW,
  );

  return textureCoordBuffer;
}

/**
 * Create normal vertices for projection surface, to properly reflect lighting on the surface
 *
 * @param {WebGLRenderingContext} gl
 * @param {number[]} normal_vectors Normal vectors for projection surface vertices
 * @return {*}  {WebGLBuffer}
 */
function InitNormalBuffer(
  gl: WebGLRenderingContext,
  normal_vectors: number[],
): WebGLBuffer {
  const normalBuffer = gl.createBuffer() as WebGLBuffer;
  gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);

  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(normal_vectors),
    gl.STATIC_DRAW,
  );

  return normalBuffer;
}

/**
 * Tell WebGL how to pull out the positions from the position
 * buffer into the vertexPosition attribute.
 *
 * @param {WebGLRenderingContext} gl
 * @param {WebGLBufferPackage} buffers
 * @param {WebGLProgramInfo} programInfo
 */
function SetPositionAttribute(
  gl: WebGLRenderingContext,
  buffers: WebGLBufferPackage,
  programInfo: WebGLProgramInfo,
) {
  const numComponents = 3;
  const type = gl.FLOAT; // the data in the buffer is 32bit floats
  const normalize = false; // don't normalize
  const stride = 0; // how many bytes to get from one set of values to the next
  // 0 = use type and numComponents above
  const offset = 0; // how many bytes inside the buffer to start from
  gl.bindBuffer(gl.ARRAY_BUFFER, buffers.position);
  gl.vertexAttribPointer(
    programInfo.attribLocations.vertexPosition,
    numComponents,
    type,
    normalize,
    stride,
    offset,
  );
  gl.enableVertexAttribArray(programInfo.attribLocations.vertexPosition);
}

/**
 * Tell WebGL how to pull out the colors from the color
 * buffer into the vertexColor attribute.
 *
 * @param {WebGLRenderingContext} gl
 * @param {WebGLBufferPackage} buffers
 * @param {WebGLProgramInfo} programInfo
 */
function SetColorAttribute(
  gl: WebGLRenderingContext,
  buffers: WebGLBufferPackage,
  programInfo: WebGLProgramInfo,
) {
  const numComponents = 4;
  const type = gl.FLOAT;
  const normalize = false;
  const stride = 0;
  const offset = 0;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffers.color);
  gl.vertexAttribPointer(
    programInfo.attribLocations.vertexColor,
    numComponents,
    type,
    normalize,
    stride,
    offset,
  );
  gl.enableVertexAttribArray(programInfo.attribLocations.vertexColor);
}

/**
 * Tell webgl how to pull out the texture coordinates from buffer
 *
 * @param {WebGLRenderingContext} gl
 * @param {WebGLBufferPackage} buffers
 * @param {WebGLProgramInfo} programInfo
 */
function SetTextureAttribute(
  gl: WebGLRenderingContext,
  buffers: WebGLBufferPackage,
  programInfo: WebGLProgramInfo,
) {
  const num = 2; // every coordinate composed of 2 values
  const type = gl.FLOAT; // the data in the buffer is 32-bit float
  const normalize = false; // don't normalize
  const stride = 0; // how many bytes to get from one set to the next
  const offset = 0; // how many bytes inside the buffer to start from
  gl.bindBuffer(gl.ARRAY_BUFFER, buffers.textureCoord);
  gl.vertexAttribPointer(
    programInfo.attribLocations.textureCoord,
    num,
    type,
    normalize,
    stride,
    offset,
  );
  gl.enableVertexAttribArray(programInfo.attribLocations.textureCoord);
}

/**
 * Tell WebGL how to pull out the normals from
 * the normal buffer into the vertexNormal attribute.
 *
 * @param {WebGLRenderingContext} gl
 * @param {WebGLBufferPackage} buffers
 * @param {WebGLProgramInfo} programInfo
 */
function SetNormalAttribute(
  gl: WebGLRenderingContext,
  buffers: WebGLBufferPackage,
  programInfo: WebGLProgramInfo,
) {
  const numComponents = 3;
  const type = gl.FLOAT;
  const normalize = false;
  const stride = 0;
  const offset = 0;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffers.normal);
  gl.vertexAttribPointer(
    programInfo.attribLocations.vertexNormal,
    numComponents,
    type,
    normalize,
    stride,
    offset,
  );
  gl.enableVertexAttribArray(programInfo.attribLocations.vertexNormal);
}

export {
  InitBuffers,
  SetNormalAttribute,
  SetPositionAttribute,
  SetColorAttribute,
  SetTextureAttribute,
};
