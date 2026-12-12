/** Where to go after signing in: only an admin page of this site (never the login page itself); else the products. */
export const adminReturnPath = (s: string | undefined) =>
  s && /^\/admin(\/[\w-]+)*\/?(\?[\w=&%.-]*)?$/.test(s) && !s.startsWith("/admin/login") ? s : "/admin/products";
