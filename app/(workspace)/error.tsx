"use client";

import { useEffect } from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";

export default function WorkspaceError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <div className="error-state"><span><TriangleAlert size={23}/></span><h1>Workspace data could not load</h1><p>{error.message}</p><button className="button button-primary" onClick={() => reset()}><RefreshCw size={14}/> Try again</button></div>;
}
