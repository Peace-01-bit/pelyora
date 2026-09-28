"use client";

import { useEffect, useMemo, useState } from "react";
import type { PointerEvent, FormEvent } from "react";
import { initialProducts } from "@/app/lib/initial-products";
import type { Perfume } from "@/app/lib/initial-products";
import { authClient } from "@/lib/auth-client";

const money = (value: number) => `₦${value.toLocaleString("en-NG")}`;
type Bag = Record<string, number>;

function Bottle({ tone, className = "" }: { tone: string; className?: string }) {
  return <div className={`bottle ${className}`} data-tone={tone}><div className="bottle-cap" /><div className="bottle-neck" /><div className="bottle-body"><span>P</span><small>PELYORA</small></div></div>;
}
function BrandMark() { return <a className="wordmark" href="#home" aria-label="Pelyora home"><span className="wordmark-mark">P</span><span>PELYORA<small>SCENT, WITH SOUL</small></span></a>; }

export function Storefront() {
  const { data: session } = authClient.useSession();
  const [products, setProducts] = useState<Perfume[]>(initialProducts);
  const [filter, setFilter] = useState("all");
  const [bag, setBag] = useState<Bag>({});
  const [introOpen, setIntroOpen] = useState(true);
  const [introExiting, setIntroExiting] = useState(false);
  const [detail, setDetail] = useState<Perfume | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [newsletterMessage, setNewsletterMessage] = useState("By subscribing, you agree to receive notes from Pelyora.");
  const [paused, setPaused] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [pointer, setPointer] = useState<number | null>(null);
  const visibleProducts = useMemo(() => products.filter((product) => filter === "all" || product.gender === filter), [filter, products]);
  const bagItems = useMemo(() => Object.entries(bag).map(([id, quantity]) => ({ product: products.find((product) => product.id === id), quantity })).filter((item): item is { product: Perfume; quantity: number } => Boolean(item.product && item.quantity > 0)), [bag, products]);
  const bagCount = Object.values(bag).reduce((sum, quantity) => sum + quantity, 0);
  const subtotal = bagItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  useEffect(() => {
    try { const stored = localStorage.getItem("pelyora-bag"); if (stored) setBag(JSON.parse(stored) as Bag); } catch { localStorage.removeItem("pelyora-bag"); }

    let active = true;
    const refresh = async () => {
      try { const response = await fetch("/api/products", { cache: "no-store" }); if (!response.ok) return; const latest = await response.json() as Perfume[]; if (active) setProducts(latest); } catch { /* The sample catalogue remains available while Neon is configured. */ }
    };
    const refreshWhenVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    void refresh();
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    const interval = window.setInterval(refresh, 5_000);
    return () => { active = false; window.clearInterval(interval); window.removeEventListener("focus", refreshWhenVisible); document.removeEventListener("visibilitychange", refreshWhenVisible); };
  }, []);
  useEffect(() => { localStorage.setItem("pelyora-bag", JSON.stringify(bag)); }, [bag]);
  useEffect(() => { if (!toast) return; const timeout = window.setTimeout(() => setToast(""), 2400); return () => window.clearTimeout(timeout); }, [toast]);
  useEffect(() => { document.body.style.overflow = introOpen || Boolean(detail) || cartOpen ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [introOpen, detail, cartOpen]);
  useEffect(() => { const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setDetail(null); setCartOpen(false); } }; window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, []);

  function leaveIntro(shop = false) { if (introExiting) return; setIntroExiting(true); window.setTimeout(() => { setIntroOpen(false); setIntroExiting(false); if (shop) document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" }); }, 420); }
  function addToBag(product: Perfume) { setBag((current) => ({ ...current, [product.id]: (current[product.id] ?? 0) + 1 })); setToast(`${product.name} added to your bag`); }
  function changeQuantity(id: string, amount: number) { setBag((current) => { const next = (current[id] ?? 0) + amount; if (next <= 0) { const copy = { ...current }; delete copy[id]; return copy; } return { ...current, [id]: next }; }); }
  function openDetails(product: Perfume) { setDetail(product); setRotation(0); }
  function moveBottle(event: PointerEvent<HTMLDivElement>) { if (pointer === null) return; setRotation((value) => Math.max(-32, Math.min(32, value + (event.clientX - pointer) * .65))); setPointer(event.clientX); }
  function submitNewsletter(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setNewsletterMessage("Thank you for joining us. A little Pelyora note is on its way."); event.currentTarget.reset(); }

  return <>
    <div className="announcement"><span>Complimentary delivery on orders over ₦150,000</span><span className="announcement-note">A little luxury, delivered.</span></div>
    <header className="site-header"><BrandMark /><button className="menu-toggle" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>☰</button><nav className={`main-nav ${menuOpen ? "open" : ""}`} aria-label="Main navigation"><a href="#collection" onClick={() => setMenuOpen(false)}>Shop all</a><a href="#story" onClick={() => setMenuOpen(false)}>Our story</a><a href="#signature" onClick={() => setMenuOpen(false)}>Find your scent</a></nav><div className="header-actions"><a className="icon-button" href="/account" aria-label={session?.user?.name ? `${session.user.name} account` : "Your account"} title={session?.user?.name ?? "Your account"}>{session?.user?.name?.trim() ? <span className="user-initial">{session.user.name.trim().charAt(0).toUpperCase()}</span> : <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5" /><path d="M4.8 20c.6-3.4 3.2-5.3 7.2-5.3s6.6 1.9 7.2 5.3" /></svg>}</a><button className="cart-trigger" aria-label="Open shopping bag" onClick={() => setCartOpen(true)}>Bag <span className="cart-count">{bagCount}</span></button></div></header>
    <main id="home">
      <section className="hero"><div className="hero-copy"><p className="eyebrow"><span /> THE ART OF A LASTING IMPRESSION</p><h1>Some things<br />are <em>felt,</em> not seen.</h1><p className="hero-intro">Find the fragrance that feels like you. Thoughtfully chosen scents for every version of your day.</p><div className="hero-actions"><a className="button button-dark" href="#collection">Explore the collection <span>↗</span></a><a className="text-link" href="#story">Discover Pelyora <span>↓</span></a></div><div className="hero-proof"><div className="proof-avatars"><span>✦</span><span>✧</span><span>✦</span></div><p><strong>Made for your moments</strong><br />Considered scents. Unforgettable presence.</p></div></div><div className="hero-art"><div className="hero-halo" /><div className="hero-frame"><img src="/storefront/pelyora-logo.jpeg" alt="Pelyora perfume, fashion and elegance logo" /></div><div className="hero-stamp"><span>THE PELYORA<br />FRAGRANCE HOUSE</span><b>✳</b><small>EST. WITH INTENTION</small></div><div className="hero-caption">No. 01 &nbsp; / &nbsp; THE SIGNATURE EDIT</div></div></section>
      <section className="trust-strip" aria-label="Pelyora promises"><div><span>✧</span> Curated with care</div><i /><div><span>✧</span> Authentic fragrances</div><i /><div><span>✧</span> A scent for every moment</div></section>
      <section className="collection section-wrap" id="collection"><div className="section-heading"><div><p className="eyebrow">THE PELYORA EDIT</p><h2>Find your <em>signature.</em></h2></div><a className="text-link" href="#collection">View all fragrances <span>↗</span></a></div><div className="collection-toolbar"><p>A considered collection, made to be worn your way.</p><div className="filter-pills" role="group" aria-label="Filter fragrances">{[["all", "All scents"], ["women", "For her"], ["men", "For him"], ["unisex", "Unisex"]].map(([value, label]) => <button key={value} className={`filter ${filter === value ? "active" : ""}`} onClick={() => setFilter(value)}>{label}</button>)}</div></div><div className="product-grid">{visibleProducts.map((product) => <article className="product-card" key={product.id}><button className="product-visual" onClick={() => openDetails(product)} aria-label={`View details for ${product.name}`}><span className="product-tag">{product.tag}</span><Bottle tone={product.tone} /><span className="quick-view">DISCOVER THE SCENT &nbsp; ↗</span></button><div className="product-meta"><span className="product-type">{product.type}</span><h3>{product.name}</h3><span className="product-size">{product.size} ml · Eau de parfum</span><div className="product-bottom"><span className="product-price">{money(product.price)}</span><button className="product-add" onClick={() => addToBag(product)}>Add to bag +</button></div></div></article>)}</div></section>
      <section className="quote-section" id="story"><div className="quote-mark">“</div><p>A fragrance is the quietest way<br />to leave the <em>loudest impression.</em></p><span>THE PELYORA POINT OF VIEW</span></section>
      <section className="signature-section" id="signature"><div className="signature-art"><div className="signature-blob" /><Bottle tone="amber" className="bottle-feature" /><div className="signature-orbit" /></div><div className="signature-copy"><p className="eyebrow">A NOTE FROM US</p><h2>Wear what<br />moves <em>you.</em></h2><p>We believe fragrance is deeply personal. It marks a beginning, brings a memory close, and turns ordinary moments into your own.</p><a href="#collection" className="button button-outline">Find your fragrance <span>↗</span></a></div></section>
      <section className="newsletter"><p className="eyebrow">A NOTE FROM PELYORA</p><h2>Good things, <em>occasionally.</em></h2><p>New scents, thoughtful rituals, and little moments of beauty. Never too much.</p><form onSubmit={submitNewsletter}><label className="sr-only" htmlFor="newsletter-email">Your email address</label><input id="newsletter-email" type="email" placeholder="Your email address" required /><button type="submit">Join us <span>→</span></button></form><small>{newsletterMessage}</small></section>
    </main>
    <footer className="site-footer"><BrandMark /><span>© 2026 Pelyora. Crafted to leave a lasting impression.</span><div><a href="#collection">Fragrances</a><a href="#story">Our story</a><a href="/account">Create an account</a><a className="admin-trigger" href="/admin" title="Administrator sign in">Admin</a></div></footer>

    {introOpen && <section className={`cinematic-intro ${introExiting ? "cinematic-intro-exiting" : ""}`} role="dialog" aria-modal="true" aria-labelledby="intro-title"><video className="cinematic-video" autoPlay muted loop playsInline preload="auto" poster="/storefront/pelyora-intro-poster.png" aria-hidden="true"><source src="https://videos.pexels.com/video-files/33233537/14160348_3840_2160_25fps.mp4" type="video/mp4" /></video><div className="cinematic-shade" /><div className="cinematic-grain" /><a className="cinematic-wordmark" href="#home" aria-label="Pelyora home"><span className="wordmark-mark">P</span><span>PELYORA<small>SCENT, WITH SOUL</small></span></a><div className="cinematic-copy"><p className="cinematic-kicker"><span /> THE PELYORA FRAGRANCE HOUSE</p><h1 id="intro-title">A scent is a story<br />you <em>carry.</em></h1><p className="cinematic-tagline">Find the fragrance that feels like you.<br />Crafted to leave a lasting impression.</p><button className="cinematic-shop" onClick={() => leaveIntro(true)}>Shop now <span>↗</span></button><button className="cinematic-skip" onClick={() => leaveIntro()}>Skip intro <span>↓</span></button></div><div className="cinematic-signature">SCENT · WITH SOUL <i /> 01 / 01</div><span className="cinematic-duration">A MOMENT, BY PELYORA</span></section>}

    {detail && <div className="overlay open" role="dialog" aria-modal="true" aria-labelledby="details-title" onClick={() => setDetail(null)}><div className="details-card" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close details" onClick={() => setDetail(null)}>×</button><div className="details-visual" onPointerDown={(event) => setPointer(event.clientX)} onPointerMove={moveBottle} onPointerUp={() => setPointer(null)} onPointerCancel={() => setPointer(null)}><span className="details-product-no">PELYORA · {detail.size} ML</span><Bottle tone={detail.tone} className="details-bottle" /><style>{`.details-bottle{transform:scale(1.45) rotateY(${rotation}deg)}`}</style><span className="rotate-hint">↻ &nbsp; DRAG TO TURN</span></div><div className="details-content"><p className="eyebrow">THE FRAGRANCE NOTES</p><h2 id="details-title">{detail.name}</h2><p>{detail.description}</p><div className="note-list"><div><span>TOP NOTES</span><p>{detail.top}</p></div><div><span>HEART NOTES</span><p>{detail.heart}</p></div><div><span>BASE NOTES</span><p>{detail.base}</p></div></div><div className="wear-note"><span>BEST WORN</span><p>{detail.wear}</p></div><div className="details-buy"><strong>{money(detail.price)}</strong><button className="button button-dark" onClick={() => addToBag(detail)}>Add to bag <span>↗</span></button></div></div></div></div>}

    {cartOpen && <div className="overlay open" id="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" onClick={() => setCartOpen(false)}><aside className="drawer" onClick={(event) => event.stopPropagation()}><div className="drawer-heading"><div><p className="eyebrow">YOUR SELECTION</p><h2 id="cart-title">Your bag <span className="cart-count">{bagCount}</span></h2></div><button className="modal-close" aria-label="Close bag" onClick={() => setCartOpen(false)}>×</button></div><div className="cart-items">{bagItems.map(({ product, quantity }) => <div className="cart-row" key={product.id}><div className="cart-thumb"><Bottle tone={product.tone} /></div><div><h3>{product.name}</h3><p>{product.size} ml · {money(product.price)}</p><div className="qty-control"><button onClick={() => changeQuantity(product.id, -1)} aria-label={`Remove one ${product.name}`}>−</button><span>{quantity}</span><button onClick={() => changeQuantity(product.id, 1)} aria-label={`Add one ${product.name}`}>+</button></div></div><span className="cart-row-price">{money(product.price * quantity)}</span></div>)}</div>{!bagItems.length ? <div className="empty-cart"><span>✧</span><p>Your bag is waiting for<br />something wonderful.</p><button className="text-link" onClick={() => setCartOpen(false)}>Explore fragrances <span>↗</span></button></div> : <div className="cart-summary"><div><span>Subtotal</span><strong>{money(subtotal)}</strong></div><p>Delivery and taxes calculated at checkout.</p><button className="button button-dark checkout-button" onClick={() => { setCartOpen(false); window.location.assign("/checkout"); }}>Continue to checkout <span>↗</span></button></div>}</aside></div>}

    {toast && <div className="toast show" role="status" aria-live="polite">{toast}</div>}
  </>;
}









