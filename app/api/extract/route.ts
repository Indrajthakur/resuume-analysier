import {handleExtract} from '../../../server/handler.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST(request:Request){return handleExtract(request);}
