import {
  InitBuffers,
  SetNormalAttribute,
  SetPositionAttribute,
  SetTextureAttribute,
} from "./WebGLBufferUtils";
import {
  deg2Rad,
  createMat4,
  mat4Perspective,
  mat4Rotate,
  createThirdPersonTransformationMatrix,
  mat4FromQuat,
  mat3ToQuat,
  mat4Mul,
  mat4Invert,
  mat4Transpose,
} from "../math/math";

class WebGLRenderer {
  private glcanvas: HTMLCanvasElement;
  // Define Horizon Position
  public Horizontal_Placement: TPSHorizonPosition = "CENTER";

  // will set to true when video can be copied to texture
  private copyVideo: boolean = false;
  private width: number = 1280;
  private height: number = 960;

  // Phi & Theta rotation angle
  public theta = 0;
  private phi = 0;

  // WebGL Object
  public gl: WebGLRenderingContext | null;

  // Shaders and Volumetric Lightings
  public vsSource = `
      attribute vec4 aVertexPosition;
      attribute vec3 aVertexNormal;
      attribute vec2 aTextureCoord;
  
      uniform mat4 uNormalMatrix;
      uniform mat4 uModelViewMatrix;
      uniform mat4 uProjectionMatrix;
  
      varying highp vec2 vTextureCoord;
      varying highp vec3 vLighting;
  
      void main(void) {
        gl_Position = uProjectionMatrix * uModelViewMatrix * aVertexPosition;
        vTextureCoord = aTextureCoord;
  
        // Apply lighting effect
  
        highp vec3 ambientLight = vec3(1, 1, 1);
        highp vec3 directionalLightColor = vec3(1, 1, 1);
        highp vec3 directionalVector = normalize(vec3(0, 1, 0));
  
        highp vec4 transformedNormal = uNormalMatrix * vec4(aVertexNormal, 1.0);
  
        highp float directional = max(dot(transformedNormal.xyz, directionalVector), 0.0);
        vLighting = ambientLight + (directionalLightColor * directional);
      }
    `;

  public fsSource = `
      varying highp vec2 vTextureCoord;
      varying highp vec3 vLighting;
  
      uniform sampler2D uSampler;
  
      void main(void) {
        highp vec4 texelColor = texture2D(uSampler, vTextureCoord);
  
        gl_FragColor = vec4(texelColor.rgb * vLighting, texelColor.a);
      }
    `;

  // Video Element
  public video = document.createElement("video") as HTMLVideoElement;
  private playing = false;
  private timeupdate = false;

  public aspectRatio = 9 / 16;
  public verticalCameraFOVDeg = 43;

  public externalCanvasScaleCompensation = 1;

  /**
   * Setup environments data for webGL
   */
  // Params to create rectangle projection surface
  public projection_surface_param: ProjectSurfaceParam = {
    base_width: 1,
    base_height: 1 * this.aspectRatio,
    scale: 1,
    depth: 1.4,
  };

  // Set texture mapping coordinate for projection surface
  public projection_surface_video_texture_coordinate = [
    1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 1.0, 1.0,
  ];

  // Set normal vectors for projection surface
  // to reflect lighting properly
  public projection_surface_video_normal_vectors = [
    0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1,
  ];

  /**
   * Creates an instance of WebGLRender.
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas: HTMLCanvasElement) {
    this.glcanvas = canvas;
    this.width = canvas.width;
    this.height = canvas.height;

    this.gl = canvas.getContext("webgl") as WebGLRenderingContext | null;
  }

  public StartWebGL() {
    this.Run();
  }

  /**
   * Runner
   *
   * @private
   * @return {*}
   */
  private Run(): void {
    // Only continue if WebGL is available and working
    if (this.gl === null) {
      alert(
        "Unable to initialize WebGL. Your browser or machine may not support it.",
      );
      return;
    }

    // Set clear color to system color
    this.gl.clearColor(0, 0, 0, 1);
    // Clear the color buffer with specified clear color
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);

    // Initialize a shader program; this is where all the lighting
    // for the vertices and so forth is established.
    const shaderProgram = this.InitShaderProgram(
      this.gl,
      this.vsSource,
      this.fsSource,
    );
    // Break if shaderProgram initialization error
    if (!shaderProgram) return;

    // Collect all the info needed to use the shader program.
    // Look up which attributes our shader program is using
    // for aVertexPosition, aVertexColor and also
    // look up uniform locations.
    const programInfo = {
      program: shaderProgram,
      attribLocations: {
        vertexPosition: this.gl.getAttribLocation(
          shaderProgram,
          "aVertexPosition",
        ),
        vertexNormal: this.gl.getAttribLocation(shaderProgram, "aVertexNormal"),
        textureCoord: this.gl.getAttribLocation(shaderProgram, "aTextureCoord"),
        vertexColor: this.gl.getAttribLocation(shaderProgram, "aEmissiveColor"),
      },
      uniformLocations: {
        projectionMatrix: this.gl.getUniformLocation(
          shaderProgram,
          "uProjectionMatrix",
        ),
        modelViewMatrix: this.gl.getUniformLocation(
          shaderProgram,
          "uModelViewMatrix",
        ),
        normalMatrix: this.gl.getUniformLocation(
          shaderProgram,
          "uNormalMatrix",
        ),
        uSampler: this.gl.getUniformLocation(shaderProgram, "uSampler"),
      },
    } as WebGLProgramInfo;

    // Here's where we call the routine that builds all the
    // objects we'll be drawing.
    const buffers = InitBuffers(
      this.gl,
      this.projection_surface_param,
      this.Horizontal_Placement,
      this.projection_surface_video_texture_coordinate,
      this.projection_surface_video_normal_vectors,
    );

    const texture = this.InitTexture(this.gl);
    const video = this.SetupVideo();

    // Flip image pixels into the bottom-to-top order that WebGL expects.
    this.gl.pixelStorei(this.gl.UNPACK_FLIP_Y_WEBGL, true);

    // Draw the scene repeatedly
    const render = () => {
      // Only continue if WebGL is available and working
      if (this.gl === null) {
        return;
      }

      if (this.copyVideo) {
        this.UpdateTexture(this.gl, texture, video);
      }

      this.DrawScene(
        this.gl,
        programInfo,
        buffers,
        texture,
        this.phi,
        this.theta,
      );

      requestAnimationFrame(render);
    };

    requestAnimationFrame(render);
  }

  /**
   * Render the WebGL
   *
   * @private
   * @param {WebGLRenderingContext} gl
   * @param {WebGLProgramInfo} programInfo
   * @param {WebGLBufferPackage} buffers
   * @param {WebGLTexture} texture
   * @param {number} phi
   * @param {number} theta
   */
  private DrawScene(
    gl: WebGLRenderingContext,
    programInfo: WebGLProgramInfo,
    buffers: WebGLBufferPackage,
    texture: WebGLTexture,
    phi: number,
    theta: number,
  ) {
    // Set clear color to system color
    gl.clearColor(0, 0, 0, 1);
    gl.clearDepth(1.0); // Clear everything
    gl.enable(gl.DEPTH_TEST); // Enable depth testing
    gl.depthFunc(gl.LEQUAL); // Near things obscure far things

    // Clear the canvas before we start drawing on it.

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Create a perspective matrix, a special matrix that is
    // used to simulate the distortion of perspective in a camera.
    // Our field of view is 20 degrees, with a width/height
    // ratio that matches the display size of the canvas
    // and we only want to see objects between 0.1 units
    // and 100 units away from the camera.

    const fieldOfView = deg2Rad(this.verticalCameraFOVDeg); // in radians
    const aspect = this.aspectRatio;
    const zNear = 0;
    const zFar = 100.0;
    const projectionMatrix = createMat4();

    // note: glmatrix.js always has the first argument
    // as the destination to receive the result.
    mat4Perspective(projectionMatrix, fieldOfView, aspect, zNear, zFar);

    // Set the drawing position to the "identity" point, which is
    // the center of the scene.
    const modelViewMatrix = createMat4();

    // Adjust Rotation Here
    // Add intermediate rotation to transform from IMU coordinate system to WebGL coordinate system
    // IMU Coordinate [imu_coordinate.png]
    // WebGL Coordinate [webgl_coordinate.png]
    mat4Rotate(
      modelViewMatrix, // destination matrix
      modelViewMatrix, // matrix to rotate
      deg2Rad(90),
      [0, 0, 1], // axis to rotate around (Z)
    );
    if (this.Horizontal_Placement == "TOPCAMERA") {
      mat4Rotate(
        modelViewMatrix, // destination matrix
        modelViewMatrix, // matrix to rotate
        deg2Rad(-90),
        [0, 1, 0], // axis to rotate around (Y)
      );
    } else {
      mat4Rotate(
        modelViewMatrix, // destination matrix
        modelViewMatrix, // matrix to rotate
        deg2Rad(90),
        [0, 1, 0], // axis to rotate around (Y)
      );
    }
    /**
     * Third Person Transformation
     */
    const quatTransformerMatrix = createMat4();
    // Get rotation compenstation 3x3 matrix
    const thirdPersonTranformerMatrix = createThirdPersonTransformationMatrix(
      phi,
      theta,
    );

    mat4FromQuat(
      quatTransformerMatrix,
      mat3ToQuat(thirdPersonTranformerMatrix),
    );
    mat4Mul(modelViewMatrix, modelViewMatrix, quatTransformerMatrix);

    /**
     * End of Third Person Transformation
     */

    const normalMatrix = createMat4();
    mat4Invert(normalMatrix, modelViewMatrix);
    mat4Transpose(normalMatrix, normalMatrix);

    // Tell WebGL how to pull out the positions from the position
    // buffer into the vertexPosition attribute.
    SetPositionAttribute(gl, buffers, programInfo);

    SetTextureAttribute(gl, buffers, programInfo);

    // setColorAttribute(gl, buffers, programInfo);

    // Tell WebGL which indices to use to index the vertices
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.indices);

    SetNormalAttribute(gl, buffers, programInfo);

    // Tell WebGL to use our program when drawing
    gl.useProgram(programInfo.program);

    // Set the shader uniforms
    gl.uniformMatrix4fv(
      programInfo.uniformLocations.projectionMatrix,
      false,
      projectionMatrix,
    );
    gl.uniformMatrix4fv(
      programInfo.uniformLocations.modelViewMatrix,
      false,
      modelViewMatrix,
    );
    gl.uniformMatrix4fv(
      programInfo.uniformLocations.normalMatrix,
      false,
      normalMatrix,
    );

    // Tell WebGL we want to affect texture unit 0
    gl.activeTexture(gl.TEXTURE0);

    // Bind the texture to texture unit 0
    gl.bindTexture(gl.TEXTURE_2D, texture);

    // Tell the shader we bound the texture to texture unit 0
    gl.uniform1i(programInfo.uniformLocations.uSampler, 0);

    {
      const vertexCount = 36;
      const type = gl.UNSIGNED_SHORT;
      const offset = 0;
      gl.drawElements(gl.TRIANGLES, vertexCount, type, offset);
    }
  }

  /**
   * Update canvas width and height, should not be lower than 960 ✕ 540
   *
   * @param {Number} width
   * @param {Number} height
   *
   */
  public SetCanvasDimension(width: number, height: number) {
    this.width = width;
    this.height = height;

    if (!this.gl) return;
    // Properly Readjust WebGL Viewport
    // Otherwise distortion happens
    this.gl.viewport(0, 0, this.width, this.height);
  }

  /**
   * Create initial texture for video to replaced later on
   *
   * @private
   * @param {WebGLRenderingContext} gl
   * @return {*}  {WebGLTexture}
   */
  private InitTexture(gl: WebGLRenderingContext): WebGLTexture {
    const texture = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, texture);

    // Because if video has to be download over the internet
    // they might take a moment until it's ready so
    // put a single pixel in the texture so we can
    // use it immediately.
    const level = 0;
    const internalFormat = gl.RGBA;
    const width = 1;
    const height = 1;
    const border = 0;
    const srcFormat = gl.RGBA;
    const srcType = gl.UNSIGNED_BYTE;
    const pixel = new Uint8Array([0, 0, 0, 150]); // opaque black
    gl.texImage2D(
      gl.TEXTURE_2D,
      level,
      internalFormat,
      width,
      height,
      border,
      srcFormat,
      srcType,
      pixel,
    );

    // Turn off mips and set wrapping to clamp to edge so it
    // will work regardless of the dimensions of the video.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

    return texture;
  }

  /**
   * Update video texture projected to WebGL
   *
   * @private
   * @param {WebGLRenderingContext} gl
   * @param {WebGLTexture} texture
   * @param {TexImageSource} video
   */
  private UpdateTexture(
    gl: WebGLRenderingContext,
    texture: WebGLTexture,
    video: TexImageSource,
  ) {
    const level = 0;
    const internalFormat = gl.RGBA;
    const srcFormat = gl.RGBA;
    const srcType = gl.UNSIGNED_BYTE;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      level,
      internalFormat,
      srcFormat,
      srcType,
      video,
    );
  }

  /**
   * Initialize a shader program, so WebGL knows how to draw our data
   *
   * @param gl
   * @param vsSource
   * @param fsSource
   * @returns
   */
  private InitShaderProgram(
    gl: WebGLRenderingContext,
    vsSource: string,
    fsSource: string,
  ): WebGLProgram | null {
    const vertexShader = this.LoadShader(gl, gl.VERTEX_SHADER, vsSource);
    const fragmentShader = this.LoadShader(gl, gl.FRAGMENT_SHADER, fsSource);

    // Return if vertex & fragment shader is null
    if (!(vertexShader && fragmentShader)) return null;

    // Create the shader program
    const shaderProgram = gl.createProgram() as WebGLProgram;
    gl.attachShader(shaderProgram, vertexShader);
    gl.attachShader(shaderProgram, fragmentShader);
    gl.linkProgram(shaderProgram);

    // If creating the shader program failed, alert

    if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
      alert(
        `Unable to initialize the shader program: ${gl.getProgramInfoLog(
          shaderProgram,
        )}`,
      );
      return null;
    }

    return shaderProgram;
  }

  /**
   * Creates a shader of the given type, uploads the source and compiles it.
   *
   * @param gl
   * @param type
   * @param source
   * @returns {WebGLShader | null}
   */
  private LoadShader(
    gl: WebGLRenderingContext,
    type: number,
    source: string,
  ): WebGLShader | null {
    const shader = gl.createShader(type) as WebGLShader;

    // Send the source to the shader object

    gl.shaderSource(shader, source);

    // Compile the shader program

    gl.compileShader(shader);

    // See if it compiled successfully

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      alert(
        `An error occurred compiling the shaders: ${gl.getShaderInfoLog(
          shader,
        )}`,
      );
      gl.deleteShader(shader);
      return null;
    }

    return shader;
  }

  /**
   * Setup all necessary video listener
   *
   * @private
   * @return {*}  {HTMLVideoElement}
   */
  private SetupVideo(): HTMLVideoElement {
    this.video.playsInline = true;
    this.video.autoplay = true;
    this.video.muted = true;
    this.video.loop = true;

    // Waiting for these 2 events ensures
    // there is data in the video

    this.video.addEventListener(
      "playing",
      () => {
        this.playing = true;
        checkReady();
      },
      true,
    );

    this.video.addEventListener(
      "timeupdate",
      () => {
        this.timeupdate = true;
        checkReady();
      },
      true,
    );

    const checkReady = () => {
      if (this.playing && this.timeupdate) {
        this.copyVideo = true;
      }
    };

    // this.video.play();

    return this.video;
  }

  /**
   * Inject mediastream into webGL
   *
   * @param {MediaStream} video Mediastream video received from webRTC
   * @return {*}  {Boolean}
   */
  public InjectVideo(video: MediaStream): Boolean {
    try {
      if (!this.playing) {
        this.video.srcObject = video;
        this.video.load();
        this.video.play();
      } else {
        this.video.pause();
        this.video.srcObject = video;
        this.video.load();
        this.video.play();
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Set Phi & Theta value, roll and pitch accordingly
   *
   * @param {number} phi
   * @param {number} theta
   */
  public SetRotation(phi: number, theta: number) {
    // Correct rotation direct (sign + -)
    this.phi = -phi;
    this.theta = -theta;
  }
}

export default WebGLRenderer;
