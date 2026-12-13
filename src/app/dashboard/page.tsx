import { ChevronRight, Wallet, TrendingUp, Receipt, MapPin } from "lucide-react";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { PageShell, PageHeader } from "@/components/PageShell";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { MAP_CONFIG } from "@/lib/reserved-zone-categories";
import { getArchivedWeekIds } from "@/lib/accounting/week";
import { computeAgentPayroll } from "@/lib/accounting/payroll";
import { HIDDEN_FROM_AGENT_LISTS_WHERE } from "@/lib/agent-filters";
import DashboardGreeting from "@/components/DashboardGreeting";
import DashboardQuickAddSale from "@/components/DashboardQuickAddSale";
import DashboardFavoriteMessages from "@/components/DashboardFavoriteMessages";
import DashboardDispoNow from "@/components/DashboardDispoNow";
import { NAV_ITEMS_BY_HREF } from "@/lib/nav-items";

// Points décoratifs (fictifs) de la mini-carte : toujours les mêmes, rien
// n'est lu en base. La vraie carte est sur /carte-biens-reserves.
const FAKE_DOT_COLORS = ["#ef4444", "#3b82f6", "#a855f7", "#ec4899", "#22c55e", "#f59e0b", "#06b6d4"];
const FAKE_DOTS: [number, number, number][] = [[41.2,39.4,2],[42.1,42.1,0],[36.7,32.9,0],[40.8,39.5,0],[43.3,44.4,0],[33.7,37.8,5],[38.2,39.3,4],[40.0,47.4,6],[45.0,34.5,2],[41.3,42.6,6],[40.7,41.4,0],[38.7,42.7,2],[45.2,34.3,4],[51.0,46.0,0],[32.0,37.7,4],[46.0,37.7,1],[41.5,38.9,1],[44.4,29.2,6],[42.3,41.7,2],[31.8,42.1,1],[39.4,41.9,2],[39.5,34.6,0],[57.3,40.5,5],[60.2,46.2,2],[68.0,41.6,4],[60.9,45.3,6],[60.7,39.3,0],[61.9,38.4,0],[63.3,50.7,5],[56.8,47.0,3],[66.0,38.4,1],[59.6,44.8,4],[51.0,40.5,3],[64.5,39.7,1],[63.1,42.0,3],[61.5,42.6,0],[61.9,43.8,5],[58.2,42.6,3],[54.8,39.6,2],[71.0,40.7,0],[58.8,40.3,4],[60.1,35.6,2],[53.1,80.2,3],[58.0,78.1,5],[47.4,81.7,1],[45.0,77.9,5],[45.3,82.3,4],[49.9,80.9,1],[37.5,76.7,4],[55.4,75.9,3],[62.3,78.9,6],[49.6,75.8,1],[58.9,72.7,0],[46.7,72.3,6],[44.8,77.7,5],[40.2,78.6,2],[60.1,61.1,1],[72.6,59.3,5],[67.1,65.1,5],[63.2,58.7,4],[62.8,62.8,0],[62.9,66.3,1],[65.6,61.8,5],[63.9,60.0,0],[67.1,60.9,1],[65.1,66.3,4],[39.9,61.5,4],[32.9,53.7,3],[35.7,52.7,0],[33.4,52.1,3],[30.1,56.2,5],[32.4,50.6,0],[78.1,31.6,6],[81.3,31.3,4],[77.5,31.0,2],[75.0,31.5,0],[68.3,73.7,4],[76.0,74.1,4],[76.4,66.3,6],[73.9,70.8,3]];

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;

  // La mini-carte des zones est une simple image (pas de lecture des zones
  // en base) : le tableau de bord charge plus vite.
  const archivedWeekIds = await getArchivedWeekIds();
  const weekWhere = { weekId: { notIn: archivedWeekIds } };

  const [weekSales, weekGarageSales] = await Promise.all([
    prisma.sale.findMany({ where: weekWhere }),
    prisma.garageSale.findMany({ where: weekWhere }),
  ]);
  const salesCount = weekSales.length;
  const totalInvoices =
    weekSales.reduce((s, x) => s + x.priceAmount, 0) + weekGarageSales.reduce((s, x) => s + x.priceAmount, 0);

  let mySalary = 0;
  let mySalesCount = 0;
  // Détail du salaire (carte vedette du design Glass).
  let myPart = 0;
  let myBonus = 0;
  let myGrade = "";
  let myRate = 0;
  let pinnedHrefs: string[] = [];
  let favoriteMessages: { id: string; content: string; groupName: string }[] = [];
  if (userId) {
    const [me, mySales, myGarageSales] = await Promise.all([
      prisma.agent.findUnique({ where: { id: userId } }),
      prisma.sale.findMany({ where: { agentId: userId, ...weekWhere } }),
      prisma.garageSale.findMany({ where: { agentId: userId, ...weekWhere } }),
    ]);
    mySalesCount = mySales.length;
    if (me) {
      try {
        pinnedHrefs = JSON.parse(me.pinnedPages || "[]");
      } catch {
        pinnedHrefs = [];
      }
      let favoriteIds: string[] = [];
      try {
        favoriteIds = JSON.parse(me.favoriteMessageIds || "[]");
      } catch {
        favoriteIds = [];
      }
      if (favoriteIds.length > 0) {
        const snippets = await prisma.textSnippet.findMany({
          where: { id: { in: favoriteIds } },
          include: { group: { select: { name: true } } },
        });
        const byId = new Map(snippets.map((s) => [s.id, s]));
        favoriteMessages = favoriteIds
          .map((id) => byId.get(id))
          .filter((s): s is NonNullable<typeof s> => !!s)
          .map((s) => ({ id: s.id, content: s.content, groupName: s.group.name }));
      }
      const [rule, bonus] = await Promise.all([
        prisma.commissionRule.findUnique({ where: { grade: me.grade } }),
        prisma.agentWeekBonus.findFirst({ where: { agentId: userId, ...weekWhere }, orderBy: { id: "desc" } }),
      ]);
      const payroll = computeAgentPayroll(
        mySales,
        rule,
        bonus ? { enabled: bonus.enabled, amount: bonus.amount } : null,
        myGarageSales
      );
      mySalary = payroll.salary;
      myPart = payroll.commission;
      myBonus = payroll.bonusAmount;
      myGrade = me.grade;
      myRate = rule?.commissionRate ?? 0;
    }
  }

  const recentSalesRaw = await prisma.sale.findMany({ where: weekWhere, orderBy: { createdAt: "desc" }, take: 15 });
  const visibleAgents = await prisma.agent.findMany({
    where: { id: { in: [...new Set(recentSalesRaw.map((s) => s.agentId))] }, ...HIDDEN_FROM_AGENT_LISTS_WHERE },
  });
  const agentById = new Map(visibleAgents.map((a) => [a.id, a]));
  const DERNIERES_VENTES = recentSalesRaw
    .filter((s) => agentById.has(s.agentId))
    .slice(0, 3)
    .map((s) => {
      const agent = agentById.get(s.agentId)!;
      return { id: s.id, agent: agent.firstName, avatarUrl: agent.avatarUrl, house: s.houseNumber, price: s.priceAmount };
    });

  return (
    <PageShell>
      <PageHeader
        title={<DashboardGreeting />}
        subtitle="Vue d'ensemble — données réelles importées"
      />

      {pinnedHrefs.length > 0 && (
        <div className="flex flex-wrap gap-2.5 mb-6">
          {pinnedHrefs.map((href) => {
            const item = NAV_ITEMS_BY_HREF.get(href);
            if (!item) return null;
            const Icon = item.icon;
            return (
              <Link
                key={href}
                href={href}
                className="card-hover glass rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-sm border border-transparent hover:border-[rgb(var(--brand-500)/0.4)] transition-colors"
              >
                <Icon size={15} className="text-[rgb(var(--brand-400))]" />
                {item.label}
              </Link>
            );
          })}
        </div>
      )}

      {/* Design Glass : grande carte du salaire + chiffres de l'agence. */}
      <div className="dg-only dg-bento mb-6">
        <div className="card-hover glass-strong rounded-xl dg-hero border border-transparent">
          <span className="flex items-center gap-2 text-xs text-[rgb(var(--muted))]">
            <span className="w-8 h-8 rounded-lg bg-[rgb(var(--brand-500)/0.16)] flex items-center justify-center">
              <Wallet size={15} className="text-[rgb(var(--brand-400))]" />
            </span>
            Mon salaire — semaine en cours
          </span>
          <span className="dg-big dg-hero-amount">
            <span className="dg-cur">$</span>
            {Math.round(mySalary).toLocaleString("fr-FR")}
          </span>
          <div className="dg-split">
            <div>
              <small>Ma part ({myRate} %)</small>
              <b>${Math.round(myPart).toLocaleString("fr-FR")}</b>
            </div>
            <div>
              <small>Prime de grade</small>
              <b>${Math.round(myBonus).toLocaleString("fr-FR")}</b>
            </div>
            <div>
              <small>Grade</small>
              <b>{myGrade || "—"}</b>
            </div>
          </div>
        </div>
        <div className="card-hover glass-strong rounded-xl p-5 border border-transparent dg-a">
          <span className="flex items-center gap-2 text-xs text-[rgb(var(--muted))]">
            <span className="w-8 h-8 rounded-lg bg-[rgb(var(--brand-500)/0.16)] flex items-center justify-center">
              <TrendingUp size={15} className="text-[rgb(var(--brand-400))]" />
            </span>
            Ventes de l&apos;agence cette semaine
          </span>
          <span className="dg-big">{salesCount}</span>
          <span className="text-xs text-[rgb(var(--muted))]">ventes enregistrées depuis lundi</span>
        </div>
        <Link href="/comptabilite/mes-ventes" className="card-hover glass-strong rounded-xl p-5 border border-transparent dg-b">
          <span className="flex items-center gap-2 text-xs text-[rgb(var(--muted))]">
            <span className="w-8 h-8 rounded-lg bg-[rgb(var(--brand-500)/0.16)] flex items-center justify-center">
              <Receipt size={15} className="text-[rgb(var(--brand-400))]" />
            </span>
            Mes ventes
          </span>
          <span className="dg-big">{mySalesCount}</span>
          <span className="text-xs text-[rgb(var(--muted))]">cette semaine</span>
        </Link>
        {/* Agents disponibles à l'heure actuelle (page Disponibilités). */}
        <div className="card-hover glass-strong rounded-xl p-5 border border-transparent dg-d">
          <DashboardDispoNow />
        </div>
        <div className="card-hover glass-strong rounded-xl p-5 border border-transparent dg-c">
          <span className="flex items-center gap-2 text-xs text-[rgb(var(--muted))]">
            <span className="w-8 h-8 rounded-lg bg-[rgb(var(--brand-500)/0.16)] flex items-center justify-center">
              <Wallet size={15} className="text-[rgb(var(--brand-400))]" />
            </span>
            Chiffre des factures
          </span>
          <span className="dg-big">${totalInvoices.toLocaleString("fr-FR")}</span>
          <span className="text-xs text-[rgb(var(--muted))]">chiffre total des factures de l&apos;agence cette semaine</span>
        </div>
      </div>

      <div className="og-only grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Link
          href="/comptabilite/mes-ventes"
          className="card-hover glass-strong rounded-xl p-4 flex flex-col gap-2.5 border border-transparent"
        >
          <span className="flex items-center justify-between">
            <span className="w-9 h-9 rounded-lg bg-[rgb(var(--brand-500)/0.14)] flex items-center justify-center">
              <Wallet size={16} className="text-[rgb(var(--brand-400))]" />
            </span>
            <ChevronRight size={14} className="text-[rgb(var(--muted))]" />
          </span>
          <span className="text-2xl font-semibold text-[rgb(var(--brand-400))]">{mySalesCount}</span>
          <span className="text-xs text-[rgb(var(--muted))]">Ma comptabilité — mes ventes</span>
        </Link>
        <div className="card-hover glass-strong rounded-xl p-4 flex flex-col gap-2.5 border border-transparent">
          <span className="w-9 h-9 rounded-lg bg-white/[0.06] flex items-center justify-center">
            <TrendingUp size={16} className="text-[rgb(var(--muted))]" />
          </span>
          <span className="text-2xl font-semibold">{salesCount}</span>
          <span className="text-xs text-[rgb(var(--muted))]">Ventes cette semaine</span>
        </div>
        <div className="card-hover glass-strong rounded-xl p-4 flex flex-col gap-2.5 border border-transparent">
          <span className="w-9 h-9 rounded-lg bg-white/[0.06] flex items-center justify-center">
            <Receipt size={16} className="text-[rgb(var(--muted))]" />
          </span>
          <span className="text-2xl font-semibold">${totalInvoices.toLocaleString("fr-FR")}</span>
          <span className="text-xs text-[rgb(var(--muted))]">Chiffre des factures</span>
        </div>
        <div
          className="card-hover rounded-xl p-4 flex flex-col gap-2.5 border border-[rgb(var(--brand-500)/0.3)] relative overflow-hidden"
          style={{ background: "linear-gradient(135deg, rgb(var(--brand-500)/0.14), rgb(var(--brand-600)/0.05))" }}
        >
          <Wallet size={56} className="absolute -right-2 -bottom-3 text-[rgb(var(--brand-500)/0.1)]" />
          <span className="w-9 h-9 rounded-lg bg-[rgb(var(--brand-500)/0.18)] flex items-center justify-center">
            <Wallet size={16} className="text-[rgb(var(--brand-400))]" />
          </span>
          <span className="text-2xl font-semibold brand-gradient-text">${mySalary.toLocaleString("fr-FR")}</span>
          <span className="text-xs text-[rgb(var(--muted))]">Mon salaire</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card-hover glass-strong rounded-xl p-5 border border-transparent">
          <Link href="/comptabilite" className="flex items-center justify-between mb-4 group">
            <h2 className="font-medium flex items-center gap-2">
              <TrendingUp size={15} className="text-[rgb(var(--brand-400))]" />
              Dernières ventes
            </h2>
            <ChevronRight
              size={16}
              className="text-[rgb(var(--muted))] group-hover:text-[rgb(var(--brand-400))] transition-colors"
            />
          </Link>
          <div className="flex flex-col gap-1">
            {DERNIERES_VENTES.length === 0 && (
              <p className="text-sm text-[rgb(var(--muted))] px-3 py-2.5">Aucune vente pour l&apos;instant.</p>
            )}
            {DERNIERES_VENTES.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-white/[0.04] transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[rgb(var(--brand-500)/0.18)] text-[rgb(var(--brand-400))] flex items-center justify-center text-xs font-medium overflow-hidden shrink-0">
                    {s.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.avatarUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      s.agent[0]
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{s.agent}</p>
                    <p className="text-xs text-[rgb(var(--muted))]">Habitation #{s.house}</p>
                  </div>
                </div>
                <span className="text-sm font-medium text-[rgb(var(--brand-400))]">${s.price.toLocaleString("fr-FR")}</span>
              </div>
            ))}
          </div>
        </div>

        <Link
          href="/carte-biens-reserves"
          className="glass-strong rounded-xl p-5 flex flex-col card-hover block border border-transparent"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-medium flex items-center gap-2">
              <MapPin size={15} className="text-[rgb(var(--brand-400))]" />
              Carte des zones réservées
            </h2>
            <ChevronRight size={16} className="text-[rgb(var(--muted))]" />
          </div>
          <div className="relative flex-1 rounded-lg overflow-hidden border border-white/[0.08] min-h-[180px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={MAP_CONFIG.imageUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
            {FAKE_DOTS.map(([x, y, c], i) => (
              <span
                key={i}
                className="absolute w-1.5 h-1.5 rounded-full -translate-x-1/2 -translate-y-1/2 ring-2 ring-black/30"
                style={{ left: `${x}%`, top: `${y}%`, backgroundColor: FAKE_DOT_COLORS[c] }}
              />
            ))}
            <span className="absolute bottom-3 right-3 text-xs font-medium rounded-full px-3 py-1.5 bg-black/45 text-white/90 backdrop-blur-sm">
              Ouvrir la carte →
            </span>
          </div>
        </Link>
      </div>

      {userId && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
          <DashboardQuickAddSale />
          <DashboardFavoriteMessages items={favoriteMessages} />
        </div>
      )}
    </PageShell>
  );
}
