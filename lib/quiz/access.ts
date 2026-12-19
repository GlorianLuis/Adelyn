/** The Gemini key to use. One pasted in the app wins over the one set on the server. */
export function keyFrom(request: Request) {
  const pasted = request.headers.get("x-gemini-key") ?? "";
  return /^[\w.-]{20,200}$/.test(pasted) ? pasted : process.env.GEMINI_API_KEY;
}

export const isLimit = (error: unknown) => (error as { status?: number })?.status === 429;
export const isBadKey = (error: unknown) => {
  const { status, message = "" } = (error ?? {}) as { status?: number; message?: string };
  return status === 401 || status === 403 || (status === 400 && /api.?key/i.test(message));
};
