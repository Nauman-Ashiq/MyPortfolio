let known: boolean | undefined;

export function hasWebGL() {
  if (known !== undefined) return known;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    known = Boolean(gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    known = false;
  }
  return known;
}
