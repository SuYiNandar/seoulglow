/** Browser mutation endpoints must reject cross-site and missing Origin headers. */
export function isSameOriginRequest(request: Request): boolean {
  return request.headers.get('origin') === new URL(request.url).origin;
}
