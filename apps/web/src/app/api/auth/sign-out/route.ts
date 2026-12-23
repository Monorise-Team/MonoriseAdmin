import { getAuth } from "@/server/auth";

export const dynamic = "force-dynamic";

/** Wylogowanie (tylko `POST` z adresu panelu). Kończy też sesję logowania operatorów. */
export const POST = (request: Request) => getAuth().signOut(request);
