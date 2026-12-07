// Petits effets du design Glass quand on fait une action (comme l'aperçu) :
// confettis, champ qui tremble, nouvelle ligne mise en valeur.
// Ne font rien en design OG, ni en Optimisation Moyen / Totale.

function effectsOn(): boolean {
  if (typeof document === "undefined") return false;
  const c = document.documentElement.classList;
  return c.contains("dglass") && !c.contains("opti-faible") && !c.contains("opti-total");
}

/** Gerbe de confettis aux couleurs du site, depuis un point de l'écran. */
export function confettiAt(x: number, y: number) {
  if (!effectsOn()) return;
  const css = getComputedStyle(document.documentElement);
  const brand = `rgb(${css.getPropertyValue("--brand-500").trim()})`;
  const brand2 = `rgb(${css.getPropertyValue("--brand-400").trim()})`;
  const cols = [brand, "#fff", "#fde68a", brand2];
  for (let i = 0; i < 70; i++) {
    const c = document.createElement("i");
    c.className = "dg-confetti";
    c.style.left = `${x}px`;
    c.style.top = `${y}px`;
    c.style.background = cols[i % cols.length];
    document.body.appendChild(c);
    const a = Math.random() * Math.PI * 2;
    const v = 120 + Math.random() * 260;
    const dx = Math.cos(a) * v;
    const dy = Math.sin(a) * v - 200;
    c.animate(
      [
        { transform: "translate(0,0) rotate(0)", opacity: 1 },
        { transform: `translate(${dx}px,${dy}px) rotate(${Math.random() * 720}deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx * 1.3}px,${dy + 420}px) rotate(${Math.random() * 1080}deg)`, opacity: 0 },
      ],
      { duration: 1400 + Math.random() * 800, easing: "cubic-bezier(.2,.6,.4,1)" },
    ).onfinish = () => c.remove();
  }
}

/** Confettis depuis le haut d'un élément (ex. le bouton cliqué). */
export function confettiFrom(el: Element | null) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  confettiAt(r.left + r.width / 2, r.top);
}

/** Fait trembler un champ mal rempli (et le borde de rouge un instant). */
export function shake(el: Element | null) {
  if (!el || !document.documentElement.classList.contains("dglass")) return;
  el.classList.remove("dg-bad");
  void (el as HTMLElement).offsetWidth;
  el.classList.add("dg-bad");
  setTimeout(() => el.classList.remove("dg-bad"), 1200);
}

/**
 * Met en valeur la ligne qui vient d'apparaître dans une liste (ex. la vente
 * ajoutée dans « Dernières ventes »), dès qu'elle s'affiche.
 */
export function highlightWhenShown(text: string, timeoutMs = 6000) {
  if (!document.documentElement.classList.contains("dglass")) return;
  const t0 = Date.now();
  const tryFind = () => {
    const nodes = document.querySelectorAll("main p, main span");
    for (const n of nodes) {
      if (n.textContent?.trim() === text) {
        const row = n.closest(".flex.items-center.justify-between") ?? n.parentElement;
        if (row) {
          row.classList.add("dg-new");
          setTimeout(() => row.classList.remove("dg-new"), 3500);
          return true;
        }
      }
    }
    return false;
  };
  const tick = () => {
    if (tryFind() || Date.now() - t0 > timeoutMs) return;
    setTimeout(tick, 250);
  };
  tick();
}
