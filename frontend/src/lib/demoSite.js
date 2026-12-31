// A small sample web page (deliberately NOT in ThemeMint colours) to try the Studio without uploading anything.
export const DEMO_SITE = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Brew & Co. - Demo cafe</title>
<style>
  :root { --brand: #1d6fd8; --accent: #f26d21; --ink: #1c2530; --soft: #f3f6fb; }
  * { box-sizing: border-box; } body { margin: 0; font-family: Georgia, serif; color: var(--ink); background: #ffffff; }
  nav { display: flex; justify-content: space-between; align-items: center; padding: 16px 40px; background: var(--brand); color: #fff; }
  nav a { color: #dbe9ff; margin-left: 22px; text-decoration: none; font: 14px sans-serif; }
  .hero { padding: 80px 40px; background: linear-gradient(135deg, #1d6fd8, #4a98f0); color: white; text-align: left; }
  .hero h1 { margin: 0 0 12px; font-size: 46px; } .hero p { max-width: 520px; color: #e6f0ff; font: 18px/1.5 sans-serif; }
  .btn { display: inline-block; padding: 12px 24px; border-radius: 8px; font: 700 15px sans-serif; border: 0; cursor: pointer; }
  .btn.primary { background: var(--accent); color: #fff; } .btn.ghost { background: transparent; border: 2px solid #fff; color: #fff; margin-left: 10px; }
  .section { padding: 50px 40px; background: var(--soft); } .section h2 { color: var(--brand); margin-top: 0; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
  .card { background: #fff; border: 1px solid #d7e0ee; border-radius: 12px; padding: 22px; box-shadow: 0 6px 18px rgba(29,111,216,.10); }
  .card h3 { margin: 0 0 6px; color: #12306b; } .card p { color: #5a6676; font: 15px/1.5 sans-serif; margin: 0 0 12px; }
  .card a { color: var(--accent); font: 700 14px sans-serif; text-decoration: none; }
  .tag { display: inline-block; background: #fde8da; color: #b4470f; padding: 3px 10px; border-radius: 20px; font: 700 12px sans-serif; }
  form { background: #fff; padding: 24px; border-radius: 12px; border: 1px solid #d7e0ee; display: flex; gap: 12px; flex-wrap: wrap; }
  input { flex: 1; min-width: 180px; padding: 12px; border: 1.5px solid #b9c7dc; border-radius: 8px; font: 15px sans-serif; }
  footer { background: #0f2547; color: #9fb3d6; padding: 28px 40px; font: 14px sans-serif; display: flex; justify-content: space-between; }
</style></head>
<body>
  <nav><strong>Brew &amp; Co.</strong><span><a href="#">Menu</a><a href="#">Stories</a><a href="#">Visit us</a></span></nav>
  <section class="hero"><h1>Coffee worth slowing down for</h1><p>Small-batch roasts, fresh pastries and a quiet corner to work from. Open every day from 7am.</p><button class="btn primary">Order online</button><button class="btn ghost">See the menu</button></section>
  <section class="section"><h2>This week's favourites</h2><div class="grid">
    <div class="card"><span class="tag">New</span><h3>Honey Latte</h3><p>Espresso, steamed milk and a spoon of wild honey.</p><a href="#">Add to order</a></div>
    <div class="card"><h3>Cardamom Bun</h3><p>Baked every morning, best eaten warm.</p><a href="#">Add to order</a></div>
    <div class="card"><h3>Cold Brew</h3><p>Steeped for 18 hours and served over ice.</p><a href="#">Add to order</a></div></div></section>
  <section class="section" style="background:#ffffff"><h2>Join our newsletter</h2><form onsubmit="return false"><input placeholder="Your email"><button class="btn primary">Subscribe</button></form></section>
  <footer><span>© 2026 Brew &amp; Co.</span><span>Privacy, Terms, Contact</span></footer>
</body></html>`;
