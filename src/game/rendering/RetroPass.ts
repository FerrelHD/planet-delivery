import {
  HalfFloatType, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, type Camera, type WebGLRenderer,
} from 'three';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uPicture;
  varying vec2 vUv;

  /** Order of a 4 by 4 dither pattern, from 0 to 1. */
  float pattern(vec2 pixel) {
    vec2 p = floor(mod(pixel, 4.0));
    vec2 coarse = floor(p * 0.5);
    vec2 fine = mod(p, 2.0);
    float a = mod(fine.x * 2.0 + fine.y * 3.0, 4.0);
    float b = mod(coarse.x * 2.0 + coarse.y * 3.0, 4.0);
    return (a * 4.0 + b + 0.5) / 16.0;
  }

  void main() {
    vec3 color = clamp(linearToOutputTexel(texture2D(uPicture, vUv)).rgb, 0.0, 1.0);
    // Grading: a little more contrast, and shadows that lean towards violet.
    color = mix(color, color * color * (3.0 - 2.0 * color), 0.16);
    color += vec3(0.014, 0.0, 0.026) * (1.0 - color);
    // 32 steps per channel, like a 15 bit console picture.
    gl_FragColor = vec4(floor(color * 31.0 + pattern(gl_FragCoord.xy)) / 31.0, 1.0);
  }
`;

/** Draws a scene with few colours and a dither pattern. The canvas itself already has the low resolution. */
export class RetroPass {
  private readonly target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, magFilter: NearestFilter, minFilter: NearestFilter });
  private readonly material = new ShaderMaterial({ vertexShader, fragmentShader, depthTest: false, depthWrite: false, uniforms: { uPicture: { value: this.target.texture } } });
  private readonly quad = new Mesh(new PlaneGeometry(2, 2), this.material);
  private readonly scene = new Scene().add(this.quad);
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly size = new Vector2();

  constructor() {
    this.quad.frustumCulled = false;
  }

  render(renderer: WebGLRenderer, scene: Scene, camera: Camera): void {
    renderer.getDrawingBufferSize(this.size);
    if (this.target.width !== this.size.x || this.target.height !== this.size.y) this.target.setSize(this.size.x, this.size.y);
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.target.dispose();
    this.material.dispose();
    this.quad.geometry.dispose();
  }
}
