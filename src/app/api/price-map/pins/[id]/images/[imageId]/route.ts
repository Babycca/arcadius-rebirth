import { NextResponse } from "next/server";

// « Carte des prix des villas » supprimée définitivement : plus d'API.
const gone = () => NextResponse.json({ error: "Supprimé" }, { status: 404 });
export const GET = gone;
export const POST = gone;
export const PATCH = gone;
export const PUT = gone;
export const DELETE = gone;
