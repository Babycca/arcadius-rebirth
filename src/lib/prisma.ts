import { PrismaClient } from "@prisma/client";

// ─── Deux bases de données ────────────────────────────────────────────────
// • la vraie base (DATABASE_URL) : le vrai site ;
// • la base de SIMULATION (DATABASE_URL_SIMULATION, facultative) : une copie
//   de la vraie base, utilisée seulement par les comptes « simulation »
//   (managers légaux qui découvrent le site). Tout ce qu'ils font va dans
//   cette copie : le vrai site n'est jamais touché.
//
// Le reste du code continue d'utiliser `prisma` comme avant : à chaque
// requête, on regarde si la personne connectée est en simulation et on
// envoie la requête vers la bonne base.

const g = globalThis as unknown as { prismaReal?: PrismaClient; prismaSim?: PrismaClient };

/** La vraie base, toujours. À n'utiliser que pour ce qui doit viser le vrai site. */
export const realPrisma: PrismaClient = g.prismaReal ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") g.prismaReal = realPrisma;

/** La base de simulation (null si elle n'est pas configurée). */
export function simulationPrisma(): PrismaClient | null {
  const url = process.env.DATABASE_URL_SIMULATION;
  if (!url) return null;
  if (!g.prismaSim) g.prismaSim = new PrismaClient({ datasources: { db: { url } } });
  return g.prismaSim;
}

// Petit cache : jeton de session → « en simulation ? »
const tokenCache = new Map<string, boolean>();

/** La requête en cours vient-elle d'un compte en simulation ? */
export async function isSimulationRequest(): Promise<boolean> {
  if (!process.env.DATABASE_URL_SIMULATION) return false;
  let raw: string | undefined;
  try {
    const { cookies } = await import("next/headers");
    const store = await cookies();
    raw =
      store.get("__Secure-next-auth.session-token")?.value ??
      store.get("next-auth.session-token")?.value;
  } catch (e) {
    // Erreurs internes de Next (rendu dynamique…) : on les laisse passer.
    if (e && typeof e === "object" && "digest" in e) throw e;
    return false; // hors d'une requête (scripts…) → vraie base
  }
  if (!raw) return false;
  if (tokenCache.get(raw) === false) return false;
  let sim = false;
  let simLogin = "";
  try {
    const { decode } = await import("next-auth/jwt");
    const token = await decode({ token: raw, secret: process.env.NEXTAUTH_SECRET ?? "" });
    sim = token?.sim === true;
    simLogin = typeof token?.username === "string" ? token.username : "";
  } catch {
    sim = false;
  }
  if (sim) {
    // Accès retiré par le Patron → la session de simulation ne marche plus.
    if (!(await simAccessStillValid(simLogin))) throw new Error("Accès simulation retiré");
    return true; // pas de cache : on revérifie l'accès (liste gardée 30 s)
  }
  if (tokenCache.size > 500) tokenCache.clear();
  tokenCache.set(raw, false);
  return false;
}

// Liste des accès simulation encore valides (lue dans la vraie base, 30 s de cache).
let simIds: { at: number; ids: Set<string> } | null = null;
async function simAccessStillValid(loginHandle: string) {
  if (!simIds || Date.now() - simIds.at > 30_000) {
    const row = await realPrisma.appSetting.findUnique({ where: { key: "simulation:comptes" } }).catch(() => null);
    let ids: string[] = [];
    try {
      ids = row ? (JSON.parse(row.value) as { id: string }[]).map((a) => a.id) : [];
    } catch {}
    simIds = { at: Date.now(), ids: new Set(ids) };
  }
  return simIds.ids.has(loginHandle.replace(/^simulation-/, ""));
}

async function pick(): Promise<PrismaClient> {
  if (!(await isSimulationRequest())) return realPrisma;
  const sim = simulationPrisma();
  // Jamais de repli sur la vraie base pour un compte en simulation.
  if (!sim) throw new Error("Simulation indisponible (DATABASE_URL_SIMULATION manquante)");
  return sim;
}

type Call = { model: string; method: string; args: unknown[] };
const CALL = Symbol("prismaCall");

/** Requête « en attente » : comme celles de Prisma, elle ne part que quand on l'attend. */
function deferred(call: Call) {
  let p: Promise<unknown> | null = null;
  const run = () =>
    (p ??= pick().then((c) =>
      (c as unknown as Record<string, Record<string, (...a: unknown[]) => Promise<unknown>>>)[call.model][call.method](
        ...call.args
      )
    ));
  return {
    [CALL]: call,
    then: (a?: (v: unknown) => unknown, b?: (e: unknown) => unknown) => run().then(a, b),
    catch: (b?: (e: unknown) => unknown) => run().catch(b),
    finally: (f?: () => void) => run().finally(f),
    [Symbol.toStringTag]: "PrismaPromise",
  };
}

const modelProxies = new Map<string, unknown>();
function modelProxy(model: string) {
  let m = modelProxies.get(model);
  if (!m) {
    m = new Proxy(
      {},
      {
        get: (_t, method) =>
          typeof method === "string" ? (...args: unknown[]) => deferred({ model, method, args }) : undefined,
      }
    );
    modelProxies.set(model, m);
  }
  return m;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_t, prop) {
    if (typeof prop !== "string") return undefined;
    if (prop === "then") return undefined; // n'est pas une promesse
    if (prop === "$transaction") {
      return async (arg: unknown, opts?: unknown) => {
        const c = await pick();
        if (Array.isArray(arg)) {
          // On rejoue chaque requête sur la bonne base, dans une vraie transaction.
          const real = arg.map((x) => {
            const call = (x as { [CALL]?: Call })[CALL];
            if (!call) return x;
            return (c as unknown as Record<string, Record<string, (...a: unknown[]) => unknown>>)[call.model][call.method](
              ...call.args
            );
          });
          return (c.$transaction as unknown as (a: unknown, o?: unknown) => Promise<unknown>)(real, opts);
        }
        return (c.$transaction as unknown as (a: unknown, o?: unknown) => Promise<unknown>)(arg, opts);
      };
    }
    if (prop.startsWith("$")) {
      return async (...args: unknown[]) => {
        const c = (await pick()) as unknown as Record<string, (...a: unknown[]) => unknown>;
        return c[prop](...args);
      };
    }
    return modelProxy(prop);
  },
});
