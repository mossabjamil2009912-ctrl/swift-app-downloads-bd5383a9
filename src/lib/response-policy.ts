/** Preserve cookie values, expiry and HttpOnly while making app cookies embed-compatible. */
export function embeddedCookie(cookie: string) {
  const parts = cookie.split(";").map(part => part.trim());
  const value = parts.shift() ?? "";
  const attributes = parts.filter(part => !/^(samesite|secure|path)(=|$)/i.test(part));
  return [value, ...attributes, "SameSite=None", "Secure", "Path=/"].join("; ");
}

export function applyResponsePolicy(response: Response, privateData: boolean) {
  const headers = new Headers(response.headers);
  const cookies = headers.getSetCookie();
  if (cookies.length) {
    headers.delete("set-cookie");
    cookies.forEach(cookie => headers.append("set-cookie", embeddedCookie(cookie)));
  }
  if (privateData) headers.set("cache-control", "private, no-store");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}