"use strict";
/* runs before the page is drawn, so a chosen theme never flashes the other one first */
try { const t = localStorage.getItem("ctf-notebook-theme"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch {}
