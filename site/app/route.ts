import shell from "../lib/shell.html?raw";
import roster from "../lib/roster.json";
export const dynamic = 'force-dynamic';
const html = shell.replace('/* @teams */',()=>JSON.stringify(roster).replaceAll('<','\\u003c'));
export function GET() {
  return new Response(html, {headers: {
    "Content-Type":"text/html; charset=utf-8","Cache-Control":"no-cache",
    "Referrer-Policy":"strict-origin-when-cross-origin","X-Content-Type-Options":"nosniff",
    "Content-Security-Policy":"object-src 'none'; base-uri 'none'; form-action 'self'"
  }});
}
