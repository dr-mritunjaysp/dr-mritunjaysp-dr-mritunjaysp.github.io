/** Small helpers shared by the WebGL scenes. */

export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const result = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(result, shader);
  }
  gl.bindAttribLocation(result, 0, "a");
  gl.linkProgram(result);
  const at = (name: string) => gl.getUniformLocation(result, name);
  return { result, at };
}

/** True while a camera tool on the page, or in a frame of it, is reading the camera. */
export function cameraIsOn() {
  const pages: (Document | null)[] = [document];
  document.querySelectorAll("iframe").forEach((frame) => {
    try {
      pages.push(frame.contentDocument);
    } catch {
      // A frame from another site can't be read.
    }
  });
  return pages.some((page) =>
    Array.from(page?.querySelectorAll("video") ?? []).some((video) => (video.srcObject as MediaStream | null)?.active),
  );
}
