import { getAuth } from "@/server/auth";

export const dynamic = "force-dynamic";

/** Przejście do logowania operatorów (`?returnTo=/ścieżka`). */
export const GET = (request: Request) => getAuth().signIn(request);
