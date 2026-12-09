import { handleApiRequest } from '../../../server/next-api.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function handle(request, { params }) {
  const { path = [] } = await params;
  return handleApiRequest(request, path);
}

export { handle as GET, handle as HEAD, handle as POST, handle as DELETE,
  handle as PUT, handle as PATCH, handle as OPTIONS };
