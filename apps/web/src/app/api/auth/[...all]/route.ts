import { getAccounts } from "../../../../server/auth";

export const GET = (request: Request) => getAccounts().auth.handler(request);
export const POST = GET;
