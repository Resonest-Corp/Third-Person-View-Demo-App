import { toRadian } from "./math/math";
import WebGLRenderer from "./base/WebGLRenderer";

class HorizontalWebGLRenderer extends WebGLRenderer {
  public Horizontal_Placement: TPSHorizonPosition = "CENTER";
  // Shaders and Volumetric Lightings
  public vsSource = `
        attribute vec4 aVertexPosition;
        attribute vec2 aTextureCoord;

        uniform mat4 uModelViewMatrix;
        uniform mat4 uProjectionMatrix;

        varying highp vec2 vTextureCoord;

        void main(void) {
            gl_Position = uProjectionMatrix * uModelViewMatrix * aVertexPosition;
            vTextureCoord = aTextureCoord;
        }
    `;

  public fsSource = `
        varying highp vec2 vTextureCoord;

        uniform sampler2D uSampler;

        void main(void) {
            gl_FragColor = texture2D(uSampler, vTextureCoord);
        }
    `;

  public aspectRatio: number = 16 / 9;
  public verticalCameraFOVDeg: number = 43.5;

  public compensationToleranceDeg = 5;
  public base_height = 1;
  public depth =
    this.base_height *
    (1 /
      Math.tan(
        toRadian(this.verticalCameraFOVDeg / 2 + this.compensationToleranceDeg),
      ));

  // Params to create rectangle projection surface
  public projection_surface_param: ProjectSurfaceParam = {
    base_width: 1 * this.aspectRatio,
    base_height: this.base_height,
    scale: 1,
    depth: this.depth + 0.5,
  };
}

export default HorizontalWebGLRenderer;
