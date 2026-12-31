import type { CubeLut } from './cubeParser'
import { createIdentityCubeLut } from './lutSample'

export type RenderOptions = {
  intensity: number
  splitPos?: number
  showOriginal?: boolean
}

export type LutRendererCanvas = HTMLCanvasElement | OffscreenCanvas

type ImageSource2D =
  | ImageBitmap
  | HTMLImageElement
  | HTMLCanvasElement
  | OffscreenCanvas
  | ImageData

const VERTEX_SHADER = `#version 300 es
layout(location = 0) in vec2 a_position;
out vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler3D;

uniform sampler2D u_image;
uniform sampler3D u_lut;
uniform float u_intensity;
uniform float u_splitPos;
uniform float u_showOriginal;
uniform vec3 u_domainMin;
uniform vec3 u_domainMax;
uniform float u_lutSize;

in vec2 v_uv;
out vec4 outColor;

void main() {
  vec4 source = texture(u_image, v_uv);
  vec3 rgb = source.rgb;

  vec3 range = max(u_domainMax - u_domainMin, vec3(1e-6));
  vec3 normalized = clamp((rgb - u_domainMin) / range, 0.0, 1.0);
  float scale = (u_lutSize - 1.0) / u_lutSize;
  float offset = 0.5 / u_lutSize;
  vec3 lutCoord = normalized * scale + vec3(offset);
  vec3 graded = texture(u_lut, lutCoord).rgb;
  vec3 mixed = mix(rgb, graded, clamp(u_intensity, 0.0, 1.0));

  bool splitOriginal = u_splitPos > 0.0 && v_uv.x < u_splitPos;
  vec3 outputRgb = (u_showOriginal > 0.5 || splitOriginal) ? rgb : mixed;
  outColor = vec4(outputRgb, source.a);
}
`

const DEFAULT_OPTIONS: Required<RenderOptions> = {
  intensity: 1,
  splitPos: 0,
  showOriginal: false,
}

export class LutWebGLRenderer {
  readonly canvas: LutRendererCanvas

  private readonly gl: WebGL2RenderingContext
  private readonly program: WebGLProgram
  private readonly vao: WebGLVertexArrayObject
  private readonly quadBuffer: WebGLBuffer
  private readonly imageTexture: WebGLTexture
  private readonly lutTexture: WebGLTexture
  private readonly uniforms: {
    image: WebGLUniformLocation
    lut: WebGLUniformLocation
    intensity: WebGLUniformLocation
    splitPos: WebGLUniformLocation
    showOriginal: WebGLUniformLocation
    domainMin: WebGLUniformLocation
    domainMax: WebGLUniformLocation
    lutSize: WebGLUniformLocation
  }

  private lutSize = 2
  private domainMin: [number, number, number] = [0, 0, 0]
  private domainMax: [number, number, number] = [1, 1, 1]
  private hasImage = false
  private lastOptions: Required<RenderOptions> = { ...DEFAULT_OPTIONS }
  private disposed = false

  constructor(canvas: LutRendererCanvas) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    })

    if (!gl) {
      throw new Error('WebGL2 is required for Baryta LUT preview.')
    }

    if (gl.isContextLost()) {
      throw new Error('WebGL2 context was lost. Reload Baryta and try again.')
    }

    this.canvas = canvas
    this.gl = gl
    this.program = compileProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER)
    this.vao = requireResource(gl.createVertexArray(), 'vertex array')
    this.quadBuffer = requireResource(gl.createBuffer(), 'quad buffer')
    this.imageTexture = requireResource(gl.createTexture(), 'image texture')
    this.lutTexture = requireResource(gl.createTexture(), 'LUT texture')
    this.uniforms = {
      image: requireUniform(gl, this.program, 'u_image'),
      lut: requireUniform(gl, this.program, 'u_lut'),
      intensity: requireUniform(gl, this.program, 'u_intensity'),
      splitPos: requireUniform(gl, this.program, 'u_splitPos'),
      showOriginal: requireUniform(gl, this.program, 'u_showOriginal'),
      domainMin: requireUniform(gl, this.program, 'u_domainMin'),
      domainMax: requireUniform(gl, this.program, 'u_domainMax'),
      lutSize: requireUniform(gl, this.program, 'u_lutSize'),
    }

    this.initializeQuad()
    this.initializeImageTexture()
    this.uploadLut(createIdentityCubeLut(2, 'Identity'))
  }

  setImage(source: ImageSource2D): void {
    this.assertAlive()
    const gl = this.gl
    const prepared = this.prepareImageSource(source)

    gl.bindTexture(gl.TEXTURE_2D, this.imageTexture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

    withUnpackFlipY(gl, () => {
      if (prepared instanceof ImageData) {
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          prepared.width,
          prepared.height,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          prepared.data,
        )
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, prepared)
      }
    })

    this.hasImage = true
    this.resizeCanvas(prepared.width, prepared.height)
  }

  setLut(lut: CubeLut): void {
    this.assertAlive()
    this.uploadLut(lut)
  }

  render(options: RenderOptions): void {
    this.assertAlive()
    const resolved = resolveOptions(options)
    this.lastOptions = resolved
    this.draw(resolved)
  }

  async exportBlob(type = 'image/png', quality?: number): Promise<Blob> {
    this.assertAlive()
    const previous = { ...this.lastOptions }
    this.render({
      intensity: previous.intensity,
      splitPos: 0,
      showOriginal: false,
    })

    try {
      return await canvasToBlob(this.canvas, type, quality)
    } finally {
      this.render(previous)
    }
  }

  copyFrameTo(target: HTMLCanvasElement | OffscreenCanvas): void {
    this.assertAlive()
    if (target.width !== this.canvas.width) {
      target.width = this.canvas.width
    }
    if (target.height !== this.canvas.height) {
      target.height = this.canvas.height
    }

    const context = target.getContext('2d')
    if (!context) {
      throw new Error('Target canvas does not expose a 2D context.')
    }

    context.drawImage(this.canvas as CanvasImageSource, 0, 0)
  }

  dispose(): void {
    if (this.disposed) {
      return
    }

    const gl = this.gl
    gl.deleteTexture(this.imageTexture)
    gl.deleteTexture(this.lutTexture)
    gl.deleteBuffer(this.quadBuffer)
    gl.deleteVertexArray(this.vao)
    gl.deleteProgram(this.program)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    this.disposed = true
  }

  private initializeQuad(): void {
    const gl = this.gl
    gl.bindVertexArray(this.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    )
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.bindVertexArray(null)
  }

  private initializeImageTexture(): void {
    const gl = this.gl
    gl.bindTexture(gl.TEXTURE_2D, this.imageTexture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    disableUnpackFlipY(gl)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([20, 20, 20, 255]),
    )
  }

  private uploadLut(lut: CubeLut): void {
    const gl = this.gl
    const max3d = gl.getParameter(gl.MAX_3D_TEXTURE_SIZE) as number
    if (lut.size > max3d) {
      throw new Error(
        `LUT size ${lut.size} exceeds this GPU's MAX_3D_TEXTURE_SIZE (${max3d}).`,
      )
    }

    disableUnpackFlipY(gl)
    gl.bindTexture(gl.TEXTURE_3D, this.lutTexture)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE)
    gl.texImage3D(
      gl.TEXTURE_3D,
      0,
      gl.RGBA16F,
      lut.size,
      lut.size,
      lut.size,
      0,
      gl.RGBA,
      gl.FLOAT,
      lut.data,
    )

    this.lutSize = lut.size
    this.domainMin = lut.domainMin
    this.domainMax = lut.domainMax
  }

  private prepareImageSource(source: ImageSource2D): ImageBitmap | HTMLImageElement | HTMLCanvasElement | OffscreenCanvas | ImageData {
    const width = source.width
    const height = source.height
    if (width < 1 || height < 1) {
      throw new Error('Cannot upload an empty image to the WebGL2 renderer.')
    }

    const maxSize = this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number
    if (width <= maxSize && height <= maxSize) {
      return source
    }

    const scale = Math.min(maxSize / width, maxSize / height)
    const targetWidth = Math.max(1, Math.floor(width * scale))
    const targetHeight = Math.max(1, Math.floor(height * scale))
    return drawScaledSource(source, targetWidth, targetHeight)
  }

  private resizeCanvas(width: number, height: number): void {
    if (this.canvas.width !== width) {
      this.canvas.width = width
    }
    if (this.canvas.height !== height) {
      this.canvas.height = height
    }
  }

  private draw(options: Required<RenderOptions>): void {
    const gl = this.gl
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    gl.clearColor(0.0784313725, 0.0784313725, 0.0784313725, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)

    if (!this.hasImage) {
      return
    }

    gl.useProgram(this.program)
    gl.bindVertexArray(this.vao)

    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.imageTexture)
    gl.uniform1i(this.uniforms.image, 0)

    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_3D, this.lutTexture)
    gl.uniform1i(this.uniforms.lut, 1)

    gl.uniform1f(this.uniforms.intensity, options.intensity)
    gl.uniform1f(this.uniforms.splitPos, options.splitPos)
    gl.uniform1f(this.uniforms.showOriginal, options.showOriginal ? 1 : 0)
    gl.uniform3f(this.uniforms.domainMin, this.domainMin[0], this.domainMin[1], this.domainMin[2])
    gl.uniform3f(this.uniforms.domainMax, this.domainMax[0], this.domainMax[1], this.domainMax[2])
    gl.uniform1f(this.uniforms.lutSize, this.lutSize)

    gl.drawArrays(gl.TRIANGLES, 0, 6)
    gl.bindVertexArray(null)
  }

  private assertAlive(): void {
    if (this.disposed) {
      throw new Error('LutWebGLRenderer has been disposed.')
    }
  }
}

function disableUnpackFlipY(gl: WebGL2RenderingContext): void {
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
}

function withUnpackFlipY(gl: WebGL2RenderingContext, upload: () => void): void {
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  try {
    upload()
  } finally {
    disableUnpackFlipY(gl)
  }
}

function resolveOptions(options: RenderOptions): Required<RenderOptions> {
  return {
    intensity: options.intensity,
    splitPos: options.splitPos ?? 0,
    showOriginal: options.showOriginal ?? false,
  }
}

function compileProgram(
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
): WebGLProgram {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource)
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource)
  const program = requireResource(gl.createProgram(), 'shader program')
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) ?? 'unknown link error'
    gl.deleteProgram(program)
    throw new Error(`WebGL2 program link failed: ${info}`)
  }

  return program
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = requireResource(gl.createShader(type), 'shader')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) ?? 'unknown compile error'
    gl.deleteShader(shader)
    throw new Error(`WebGL2 shader compile failed: ${info}`)
  }
  return shader
}

function requireUniform(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  name: string,
): WebGLUniformLocation {
  const location = gl.getUniformLocation(program, name)
  if (!location) {
    throw new Error(`WebGL2 uniform "${name}" was not found.`)
  }
  return location
}

function requireResource<T>(value: T | null, label: string): T {
  if (!value) {
    throw new Error(`Failed to allocate WebGL2 ${label}.`)
  }
  return value
}

function drawScaledSource(
  source: ImageSource2D,
  width: number,
  height: number,
): HTMLCanvasElement | OffscreenCanvas {
  const canvas = createScratchCanvas(width, height)
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Unable to create a 2D context for image downscaling.')
  }

  if (source instanceof ImageData) {
    const imageCanvas = createScratchCanvas(source.width, source.height)
    const imageContext = imageCanvas.getContext('2d')
    if (!imageContext) {
      throw new Error('Unable to create a 2D context for ImageData upload.')
    }
    imageContext.putImageData(source, 0, 0)
    context.drawImage(imageCanvas as CanvasImageSource, 0, 0, width, height)
    return canvas
  }

  context.drawImage(source as CanvasImageSource, 0, 0, width, height)
  return canvas
}

function createScratchCanvas(width: number, height: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height)
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

async function canvasToBlob(
  canvas: LutRendererCanvas,
  type: string,
  quality?: number,
): Promise<Blob> {
  if ('convertToBlob' in canvas) {
    return quality === undefined
      ? canvas.convertToBlob({ type })
      : canvas.convertToBlob({ type, quality })
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas export produced an empty blob.'))
          return
        }
        resolve(blob)
      },
      type,
      quality,
    )
  })
}
