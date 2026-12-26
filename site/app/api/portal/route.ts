import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../chatgpt-auth';
import { servePortal } from '../../../lib/portal.mjs';
export const dynamic = 'force-dynamic';
async function route(req: Request) {
  const user=await getChatGPTUser();
  return servePortal(req,env,user);
}
export { route as GET, route as POST };
