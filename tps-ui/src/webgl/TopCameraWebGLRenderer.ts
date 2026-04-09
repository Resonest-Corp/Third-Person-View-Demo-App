import { toRadian } from "./math/math";
import WebGLRenderer from "./base/WebGLRenderer";

class TopCameraWebGLRenderer extends WebGLRenderer {
  public Horizontal_Placement: TPSHorizonPosition = "CENTER";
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

  // Normal shader without distortion correction
  public fsSource = `
    varying highp vec2 vTextureCoord;
    varying highp vec3 vLighting;

    uniform sampler2D uSampler;

    void main(void) {
        highp vec4 texelColor = texture2D(uSampler, vTextureCoord);

        gl_FragColor = vec4(texelColor.rgb * vLighting, texelColor.a);
    }
  `;

  public aspectRatio = 9 / 16;
  // Virtual Camera FOV
  public verticalCameraFOVDeg = 100.36;
  // Physical Camera Fov
  public physicalCameraFOVDeg = 100.36;

  public compensationToleranceDeg = 0;
  public base_width = 1;
  // public depth = this.base_width * (1 / Math.tan(toRadian(this.verticalCameraFOVDeg / 2 + this.compensationToleranceDeg)));

  public depth =
    this.base_width / Math.tan(toRadian(this.physicalCameraFOVDeg / 2));

  public projection_surface_param: ProjectSurfaceParam = {
    base_width: this.base_width,
    base_height: 1 * this.aspectRatio,
    scale: 1,
    depth: this.depth,
  };

  constructor(
    canvas: HTMLCanvasElement,
    cameraCalibrationParams?: CameraCalibrationParams,
  ) {
    super(canvas);

    if (!cameraCalibrationParams) return;
    if (cameraCalibrationParams.intrinsic.every((x) => x == 0)) return;

    // Apply Distortion Correction Shader Logic
    this.fsSource = `
      precision highp float;

      varying highp vec2 vTextureCoord; // Passed from vertex shader (0,0) to (1,1)
      // varying highp vec3 vLighting; // Keep if used

      uniform sampler2D uSampler; // Input camera texture

      // --- Intrinsics from calibration ---
      // Defined for uResolution (calibration AND texture resolution)
      vec2 uFocal = vec2(${cameraCalibrationParams.intrinsic[0]}, ${cameraCalibrationParams.intrinsic[1]});        // fx, fy (in pixels, for uResolution)
      vec2 uCenter = vec2(${cameraCalibrationParams.intrinsic[2]}, ${cameraCalibrationParams.intrinsic[3]});       // cx, cy (in pixels, for uResolution)
      vec3 uK = vec3(${cameraCalibrationParams.distortion.radial.join(",")});            // k1, k2, k3 radial distortion coefficients

      // --- Resolution of the input texture AND calibration ---
      vec2 uResolution = vec2(${cameraCalibrationParams.cal_resolution.width.toFixed(1)}, ${cameraCalibrationParams.cal_resolution.height.toFixed(1)});

      void main(void) {
        // Step 1: Consider vTextureCoord as the target UVs for an ideal, undistorted texture.
        // Convert these UVs to pixel coordinates in this ideal texture space,
        // assuming the ideal texture has the dimensions uResolution.
        vec2 ideal_target_px = vTextureCoord * uResolution;

        // Step 2: Normalize ideal_target_px to the ideal pinhole camera's
        // normalized projection space (x', y'). Use the original camera intrinsics.
        vec2 x_prime = (ideal_target_px - uCenter) / uFocal;

        // Step 3: Apply the radial distortion model (forwards) to find x_tilde.
        // This calculates where the ideal normalized point (x_prime) would
        // appear in the distorted normalized space.
        float r2 = dot(x_prime, x_prime);
        float r4 = r2 * r2;
        float r6 = r4 * r2;
        float radial_distortion_factor = 1.0 + uK.x * r2 + uK.y * r4 + uK.z * r6;
        vec2 x_tilde = x_prime * radial_distortion_factor; // x_tilde is the distorted normalized coordinate

        // Step 4: Convert x_tilde (distorted normalized coordinates)
        // back to pixel coordinates in the *original camera texture's space* (uSampler).
        // Use the original uFocal and uCenter, as these define the mapping for uSampler.
        vec2 distorted_texture_px = x_tilde * uFocal + uCenter;

        // Step 5: Normalize distorted_texture_px to UV coordinates (0.0 to 1.0)
        // for sampling uSampler. This uses uResolution (the actual resolution of uSampler).
        vec2 texCoord_to_sample = distorted_texture_px / uResolution;

        // Sample the input texture at the calculated distorted coordinates
        vec4 color = texture2D(uSampler, texCoord_to_sample);

        // Apply vLighting if needed:
        // gl_FragColor = vec4(color.rgb * vLighting, color.a);
        gl_FragColor = color;
      }
    `;
  }

  calculateScaleToCompensate(compensationToleranceDeg: number) {
    this.compensationToleranceDeg = compensationToleranceDeg;
    // Calculate Scale required to masked output image for at least {compensationToleranceDeg} degrees
    const x =
      this.base_width / Math.sin(toRadian(this.physicalCameraFOVDeg / 2));
    const y =
      Math.sin(toRadian(Math.abs(this.compensationToleranceDeg))) /
      (Math.sin(
        toRadian(
          90 +
            this.physicalCameraFOVDeg / 2 -
            Math.abs(this.compensationToleranceDeg),
        ),
      ) *
        x);
    const canSee = this.base_width - y;
    this.externalCanvasScaleCompensation = this.base_width / canSee;
    return this.externalCanvasScaleCompensation;
  }

  /**
   * Inject video URL into webGL
   *
   * @param {MediaStream} video Video URL from public folder
   * @return {*}  {Boolean}
   */
  public InjectVideoURL(video: string): Boolean {
    try {
      this.video.src = video;
      this.video.loop = false;
      this.video.load();
      this.video.play();
      return true;
    } catch (error) {
      return false;
    }
  }
}

export default TopCameraWebGLRenderer;
