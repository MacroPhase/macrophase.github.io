"use strict";

(function () {
  const REPO = "MacroPhase/App";
  const API = "https://api.github.com/repos/" + REPO;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- Headline word split ---------- */

  function splitWords(el) {
    let index = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(" "));
              return;
            }
            const outer = document.createElement("span");
            outer.className = "w";
            const inner = document.createElement("i");
            inner.style.setProperty("--i", index++);
            inner.textContent = part;
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== "BR") {
          // Gradient text needs the gradient on each word, so keep the class on the inner span.
          if (child.className) {
            const cls = child.className;
            const words = child.textContent.split(/(\s+)/);
            const frag = document.createDocumentFragment();
            words.forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) {
                frag.appendChild(document.createTextNode(" "));
                return;
              }
              const outer = document.createElement("span");
              outer.className = "w";
              const inner = document.createElement("i");
              inner.className = cls;
              inner.style.setProperty("--i", index++);
              inner.textContent = part;
              outer.appendChild(inner);
              frag.appendChild(outer);
            });
            node.replaceChild(frag, child);
          } else {
            walk(child);
          }
        }
      });
    };
    walk(el);
  }

  /* ---------- Reveal on scroll ---------- */

  function initReveal() {
    const targets = $$("[data-reveal], [data-split], [data-inview]");
    if (reduced || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.18, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((el) => io.observe(el));
  }

  /* ---------- Scroll: progress, nav, parallax, sticky download ---------- */

  function initScroll() {
    const nav = $(".nav");
    const mobileBar = $(".mobile-download");
    const download = $("#download");
    const parallax = $$("[data-parallax]");
    let ticking = false;

    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      document.documentElement.style.setProperty("--scroll", max > 0 ? (y / max).toFixed(4) : 0);
      if (nav) nav.classList.toggle("scrolled", y > 24);

      if (mobileBar) {
        const top = download ? download.getBoundingClientRect().top : Infinity;
        mobileBar.classList.toggle("show", y > window.innerHeight * 0.7 && top > window.innerHeight * 0.6);
      }

      if (!reduced) {
        parallax.forEach((el) => {
          const rect = el.getBoundingClientRect();
          const mid = rect.top + rect.height / 2 - window.innerHeight / 2;
          el.style.transform = "translate3d(0," + (mid * -parseFloat(el.dataset.parallax)).toFixed(1) + "px,0)";
        });
      }
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", update);
    update();
  }

  function initNav() {
    const links = $$(".nav-links a[href^='#']");
    const map = new Map();
    links.forEach((a) => {
      const section = $(a.getAttribute("href"));
      if (section) map.set(section, a);
    });
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            links.forEach((a) => a.classList.remove("active"));
            map.get(entry.target).classList.add("active");
          });
        },
        { rootMargin: "-45% 0px -50% 0px" }
      );
      map.forEach((_, section) => io.observe(section));
    }

    const toggle = $(".nav-toggle");
    const close = () => {
      document.body.classList.remove("menu-open");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    };
    if (toggle) {
      toggle.addEventListener("click", () => {
        const open = document.body.classList.toggle("menu-open");
        toggle.setAttribute("aria-expanded", String(open));
      });
    }
    $$(".mobile-menu a").forEach((a, i) => {
      a.style.setProperty("--i", i);
      a.addEventListener("click", close);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
  }

  /* ---------- Marquees: clone once so the loop is seamless ---------- */

  function initMarquees() {
    if (reduced) return;
    $$(".marquee-track").forEach((track) => {
      Array.from(track.children).forEach((child) => {
        const clone = child.cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        $$("img", clone).forEach((img) => (img.alt = ""));
        track.appendChild(clone);
      });
    });
  }

  /* ---------- Pointer effects ---------- */

  function initPointer() {
    if (reduced || !window.matchMedia("(hover: hover)").matches) return;

    const hero = $(".hero");
    const phone = $(".hero-phone");
    if (hero && phone) {
      hero.addEventListener("pointermove", (e) => {
        const x = e.clientX / window.innerWidth - 0.5;
        const y = e.clientY / window.innerHeight - 0.5;
        phone.style.setProperty("--ry", (-9 + x * 14).toFixed(2) + "deg");
        phone.style.setProperty("--rx", (4 - y * 10).toFixed(2) + "deg");
      });
      hero.addEventListener("pointerleave", () => {
        phone.style.removeProperty("--ry");
        phone.style.removeProperty("--rx");
      });
    }

    $$("[data-magnetic]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width / 2) * 0.18;
        const y = (e.clientY - rect.top - rect.height / 2) * 0.3;
        el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });
  }

  /* ---------- Count-up numbers ---------- */

  function initCounters() {
    const els = $$("[data-count]");
    const run = (el) => {
      const target = parseFloat(el.dataset.count);
      const suffix = el.dataset.suffix || "";
      if (reduced) {
        el.textContent = target.toLocaleString("en-US") + suffix;
        return;
      }
      const start = performance.now();
      const duration = 1600;
      const tick = (now) => {
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        const eased = 1 - Math.pow(1 - t, 4);
        el.textContent = Math.round(target * eased).toLocaleString("en-US") + suffix;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    if (!("IntersectionObserver" in window)) {
      els.forEach(run);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          run(entry.target);
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Crossfading screenshots ---------- */

  function initCycles() {
    $$(".cycle").forEach((stack) => {
      const imgs = $$("img", stack);
      if (imgs.length < 2 || reduced) return;
      let i = 0;
      setInterval(() => {
        if (document.hidden) return;
        imgs[i].classList.remove("on");
        i = (i + 1) % imgs.length;
        imgs[i].classList.add("on");
      }, parseInt(stack.dataset.interval || "3800", 10));
    });
  }

  /* ---------- Coach demo ---------- */

  const SPARK =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.5c.6 5.6 4.9 9.9 10.5 10.5-5.600.6-9.900 4.900-10.500 10.500C11.400 16.900 7.100 12.600 1.500 12 7.100 11.400 11.400 7.100 12 1.500z"/></svg>';

  // Each scenario mirrors a conversation captured from the app.
  const SCENARIOS = {
    log: [
      { user: "Log a post-workout shake: 35g whey and 300ml milk" },
      {
        actions: [
          ["🔍", 'Searching "milk"'],
          ["🥤", "Logging Whey protein"],
          ["🥛", "Logging Whole milk"]
        ]
      },
      { approve: { title: "35g Whey protein", meta: "Whey protein · 35g · 140 kcal" } },
      {
        bot:
          "I've logged your post-workout shake:<ul><li><b>Whey protein (35g):</b> 140 kcal | 28g P | 2.8g C | 2.1g F</li><li><b>Whole milk (300g):</b> 183 kcal | 9.6g P | 14.4g C | 9.9g F</li></ul><b>Total: 323 kcal and 37.6g protein.</b>"
      }
    ],
    chart: [
      { user: "What's my protein this week" },
      {
        actions: [
          ["📈", "Looking at recent trends"],
          ["🎯", "Reviewing targets"],
          ["📊", "Building a visual"]
        ]
      },
      {
        chart: {
          title: "Protein, last 7 days",
          bars: [75, 74, 50, 91, 60, 66, 0],
          text:
            "You've been averaging <b>151g of protein per day</b> over the last week, which is right on your 150g target."
        }
      }
    ],
    plan: [
      { user: "🍪 What can I snack on that fits my macros?" },
      {
        actions: [
          ["🎯", "Reviewing targets"],
          ["📊", "Checking today's intake"]
        ]
      },
      {
        bot:
          "You've got plenty of room left in your day. You're sitting at <b>1,001 calories out of your 2,750 target</b>, so you have around 1,750 calories to work with.<br><br>Want something protein-focused to help hit your targets, or are you craving another treat?"
      }
    ]
  };

  function initChat() {
    const root = $("#chat-demo");
    if (!root) return;
    const body = $(".chat-body", root);
    const typed = $(".typed", root);
    const placeholder = $(".ph", root);
    const send = $(".send", root);
    const tabs = $$(".scenario-tabs button[data-scenario]");
    const order = Object.keys(SCENARIOS);
    let token = 0;
    let current = order[0];
    let started = false;

    const add = (cls, html) => {
      const el = document.createElement("div");
      el.className = "msg " + cls;
      el.innerHTML = html;
      body.appendChild(el);
      while (body.children.length > 7) body.removeChild(body.firstChild);
      return el;
    };
    const bot = (inner) =>
      add("bot", '<span class="av">' + SPARK + '</span><div class="bubble">' + inner + "</div>");

    function chartHtml(c) {
      const bars = c.bars
        .map((h, i) => '<i style="--h:' + h + ";--i:" + i + '"></i>')
        .join("");
      const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => "<span>" + d + "</span>").join("");
      return (
        '<div class="mini-chart"><h5>' +
        c.title +
        '</h5><div class="mini-bars">' +
        bars +
        '</div><div class="mini-days">' +
        days +
        "</div></div>" +
        c.text
      );
    }

    function renderInstant(name) {
      body.innerHTML = "";
      SCENARIOS[name].forEach((step) => {
        if (step.user) add("user", step.user);
        if (step.actions) {
          add(
            "actions",
            '<div class="head">' + SPARK + "Finished · " + step.actions.length + " actions</div>" +
              step.actions.map((a) => '<div class="row">' + a[0] + " " + a[1] + "</div>").join("")
          );
        }
        if (step.bot) bot(step.bot);
        if (step.chart) bot(chartHtml(step.chart));
      });
    }

    async function play(name) {
      const my = ++token;
      const alive = () => my === token;
      current = name;
      tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.scenario === name)));
      body.innerHTML = "";
      typed.textContent = "";
      placeholder.hidden = false;
      send.classList.remove("hot");

      if (reduced) {
        renderInstant(name);
        return;
      }

      bot("Welcome to Phase. Ask me anything about your nutrition, weight trends, activity or sleep.");
      await sleep(700);

      for (const step of SCENARIOS[name]) {
        if (!alive()) return;

        if (step.user) {
          placeholder.hidden = true;
          typed.classList.add("caret");
          for (const ch of step.user) {
            if (!alive()) return;
            typed.textContent += ch;
            await sleep(18 + Math.random() * 30);
          }
          send.classList.add("hot");
          await sleep(380);
          if (!alive()) return;
          typed.textContent = "";
          typed.classList.remove("caret");
          placeholder.hidden = false;
          send.classList.remove("hot");
          add("user", step.user);
          await sleep(500);
        }

        if (step.actions) {
          const box = add("actions", '<div class="head working">' + SPARK + "<span>Working…</span></div>");
          for (const a of step.actions) {
            await sleep(620);
            if (!alive()) return;
            const row = document.createElement("div");
            row.className = "row";
            row.textContent = a[0] + " " + a[1];
            box.appendChild(row);
          }
          await sleep(500);
          if (!alive()) return;
          const head = $(".head", box);
          head.classList.remove("working");
          $("span", head).textContent = "Finished · " + step.actions.length + " actions";
        }

        if (step.approve) {
          const card = add(
            "approve",
            "<small>Phase wants to log food</small><strong>" +
              step.approve.title +
              '</strong><div class="meta">' +
              step.approve.meta +
              '</div><div class="btns"><span class="yes">Approve</span><span>Deny</span></div>'
          );
          await sleep(1400);
          if (!alive()) return;
          $(".yes", card).classList.add("tap");
          await sleep(320);
          if (!alive()) return;
          card.classList.add("done");
          $(".yes", card).classList.remove("tap");
          $(".yes", card).textContent = "Approved";
          await sleep(350);
        }

        if (step.bot || step.chart) {
          const wait = bot('<span class="typing"><i></i><i></i><i></i></span>');
          await sleep(1000);
          if (!alive()) return;
          $(".bubble", wait).innerHTML = step.bot || chartHtml(step.chart);
        }
        await sleep(400);
      }

      await sleep(5200);
      if (alive()) play(order[(order.indexOf(name) + 1) % order.length]);
    }

    tabs.forEach((tab) => tab.addEventListener("click", () => play(tab.dataset.scenario)));

    if (!("IntersectionObserver" in window)) {
      play(current);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !started) {
            started = true;
            play(current);
          }
        });
      },
      { threshold: 0.35 }
    );
    io.observe(root);
  }

  /* ---------- Food search demo ---------- */

  const SEARCHES = [
    {
      q: "blueberry",
      rows: [
        ["🫐", "Blueberries, raw", "57 kcal · per 100 g", "Lab Reference"],
        ["🥣", "Blueberry skyr", "Last logged 08:14", "Custom Food"],
        ["🧁", "Blueberry muffin", "377 kcal · per 100 g", "Crowd Sourced"]
      ]
    },
    {
      q: "chicken breast",
      rows: [
        ["🍗", "Chicken breast, raw", "120 kcal · per 100 g", "Lab Reference"],
        ["🍗", "Chicken breast, grilled", "Last logged 19:40", "Locally Edited"],
        ["🥪", "Chicken breast slices", "105 kcal · per 100 g", "Crowd Sourced"]
      ]
    },
    {
      q: "5449000000996",
      rows: [["🥤", "Barcode match", "Type a barcode number to jump straight to the product", "Barcode"]]
    }
  ];

  function initSearch() {
    const root = $("#search-demo");
    if (!root) return;
    const q = $(".q", root);
    const list = $(".results", root);
    const render = (rows) => {
      list.innerHTML = rows
        .map(
          (r, i) =>
            '<li style="--i:' + i + '"><span class="emo">' + r[0] + "</span><span><b>" + r[1] + "</b><small>" + r[2] +
            '</small></span><span class="badge">' + r[3] + "</span></li>"
        )
        .join("");
    };

    if (reduced) {
      q.textContent = SEARCHES[0].q;
      render(SEARCHES[0].rows);
      return;
    }

    let running = false;
    async function loop() {
      running = true;
      let i = 0;
      for (;;) {
        const s = SEARCHES[i % SEARCHES.length];
        q.textContent = "";
        list.innerHTML = "";
        for (const ch of s.q) {
          q.textContent += ch;
          await sleep(70 + Math.random() * 60);
        }
        await sleep(220);
        render(s.rows);
        await sleep(3600);
        i++;
      }
    }
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !running) loop();
    });
    io.observe(root);
  }

  /* ---------- Releases from GitHub ---------- */

  const ASSET_LABELS = [
    [/arm64-v8a/i, "Android · most phones", "arm64-v8a"],
    [/universal/i, "Android · universal", "all ABIs"],
    [/armeabi-v7a/i, "Android · older 32-bit phones", "armeabi-v7a"],
    [/x86_64/i, "Android · x86_64", "emulators"],
    [/x86/i, "Android · x86", "emulators"],
    [/wear/i, "Wear OS watch app", "sideload"]
  ];

  const escapeHtml = (s) =>
    s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function inlineMd(text) {
    return escapeHtml(text)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,!?]|$)/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" rel="noopener">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" rel="noopener">$2</a>');
  }

  function renderMarkdown(md) {
    const lines = md.replace(/\r\n/g, "\n").split("\n");
    let html = "";
    let depth = 0;
    let para = [];
    const closeLists = (to) => {
      while (depth > to) {
        html += "</ul>";
        depth--;
      }
    };
    const flush = () => {
      if (para.length) {
        html += "<p>" + inlineMd(para.join(" ")) + "</p>";
        para = [];
      }
    };
    lines.forEach((raw) => {
      const line = raw.replace(/\s+$/, "");
      const heading = line.match(/^#{1,6}\s+(.*)$/);
      const bullet = line.match(/^(\s*)[-*]\s+(.*)$/);
      if (!line.trim() || /^-{3,}$/.test(line.trim())) {
        flush();
        closeLists(0);
      } else if (heading) {
        flush();
        closeLists(0);
        html += "<h4>" + inlineMd(heading[1]) + "</h4>";
      } else if (bullet) {
        flush();
        const level = Math.floor(bullet[1].length / 2) + 1;
        while (depth < level) {
          html += "<ul>";
          depth++;
        }
        closeLists(level);
        html += "<li>" + inlineMd(bullet[2]) + "</li>";
      } else {
        closeLists(0);
        para.push(line.replace(/^>\s?/, "").trim());
      }
    });
    flush();
    closeLists(0);
    return html;
  }

  const fmtDate = (iso) =>
    new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const fmtSize = (bytes) => Math.round(bytes / 1048576) + " MB";
  const DL_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0-5-5m5 5 5-5M4 21h16"/></svg>';
  const ARROW =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';

  function applyLatest(data) {
    const assets = (data.assets || []).filter((a) => /\.apk$/i.test(a.name));
    const main =
      assets.find((a) => /arm64-v8a/i.test(a.name)) ||
      assets.find((a) => /universal/i.test(a.name)) ||
      assets.find((a) => !/wear/i.test(a.name));

    if (main) $$("[data-download]").forEach((a) => (a.href = main.browser_download_url));
    const wear = assets.find((a) => /wear/i.test(a.name));
    if (wear) $$("[data-download-wear]").forEach((a) => (a.href = wear.browser_download_url));

    $$("[data-version]").forEach((el) => (el.textContent = data.tag_name));
    if (data.published_at) $$("[data-release-date]").forEach((el) => (el.textContent = fmtDate(data.published_at)));
    if (data.name) $$("[data-release-title]").forEach((el) => (el.textContent = data.name));
    $$("[data-release-link]").forEach((a) => (a.href = data.html_url));

    const list = $("#asset-list");
    if (list && assets.length) {
      const order = (name) => {
        const i = ASSET_LABELS.findIndex((l) => l[0].test(name));
        return i < 0 ? 99 : i;
      };
      list.innerHTML = assets
        .slice()
        .sort((a, b) => order(a.name) - order(b.name))
        .map((a) => {
          const label = ASSET_LABELS.find((l) => l[0].test(a.name));
          return (
            '<li><a href="' + escapeHtml(a.browser_download_url) + '"><span>' +
            escapeHtml(label ? label[1] : a.name) + "</span><small>" +
            escapeHtml((label ? label[2] + " · " : "") + fmtSize(a.size)) + "</small>" + DL_ICON + "</a></li>"
          );
        })
        .join("");
    }

    const notes = $("#release-notes");
    if (notes && data.body) notes.innerHTML = renderMarkdown(data.body);
  }

  function applyTimeline(releases) {
    const list = $("#release-timeline");
    if (!list || !releases.length) return;
    list.innerHTML = releases
      .filter((r) => !r.draft)
      .slice(0, 7)
      .map(
        (r) =>
          '<li><a href="' + escapeHtml(r.html_url) + '" rel="noopener"><time datetime="' + escapeHtml(r.published_at) + '">' +
          fmtDate(r.published_at) + '</time><span class="v">' + escapeHtml(r.tag_name) + "</span><b>" +
          escapeHtml(r.name || r.tag_name) + "</b>" + ARROW + "</a></li>"
      )
      .join("");
    const count = $("[data-release-count]");
    if (count && releases.length >= 30) count.textContent = releases.length + "+";
  }

  async function initReleases() {
    try {
      const res = await fetch(API + "/releases?per_page=100", { headers: { Accept: "application/vnd.github+json" } });
      if (!res.ok) throw new Error("GitHub API " + res.status);
      const releases = await res.json();
      const latest = releases.find((r) => !r.draft && !r.prerelease) || releases[0];
      if (latest) applyLatest(latest);
      applyTimeline(releases);
    } catch (error) {
      // The page ships with the last known release baked in, so this is only a missed refresh.
      console.warn("Could not refresh release info from GitHub.", error);
    }
  }

  /* ---------- Web app preview tabs ---------- */

  function initWeb() {
    const app = $("#webapp");
    if (!app) return;
    const tabs = $$("[data-web]");
    const url = $("[data-web-url]");
    const date = $("[data-web-date]", app);
    const order = ["today", "nutrition", "body"];
    let current = 0;
    let timer = null;
    let stopped = reduced;
    if (date) date.textContent = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

    const show = (name) => {
      current = order.indexOf(name);
      $$(".wa-page", app).forEach((page) => (page.hidden = page.dataset.page !== name));
      tabs.forEach((tab) => {
        const on = tab.dataset.web === name;
        tab.classList.toggle("on", on);
        if (tab.hasAttribute("aria-selected")) tab.setAttribute("aria-selected", String(on));
      });
      if (url) url.textContent = name;
    };

    tabs.forEach((tab) =>
      tab.addEventListener("click", () => {
        stopped = true;
        clearInterval(timer);
        show(tab.dataset.web);
      })
    );

    // Cycle through the views while the preview is on screen, until someone picks one.
    if (!stopped && "IntersectionObserver" in window) {
      new IntersectionObserver(
        ([entry]) => {
          clearInterval(timer);
          if (entry.isIntersecting && !stopped) timer = setInterval(() => show(order[(current + 1) % order.length]), 4500);
        },
        { threshold: 0.4 }
      ).observe(app);
    }
  }

  /* ---------- Donate dialog ---------- */

  function initDonate() {
    const dialog = $("#donate-dialog");
    if (!dialog || typeof dialog.showModal !== "function") return;
    $$("[data-donate]").forEach((el) =>
      el.addEventListener("click", (e) => {
        e.preventDefault();
        dialog.showModal();
      })
    );
    $$("[data-close]", dialog).forEach((el) => el.addEventListener("click", () => dialog.close()));
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
  }

  /* ---------- Boot ---------- */

  document.addEventListener("DOMContentLoaded", () => {
    $$("[data-split]").forEach(splitWords);
    $$("[data-year]").forEach((el) => (el.textContent = String(new Date().getFullYear())));
    initMarquees();
    initReveal();
    initScroll();
    initNav();
    initPointer();
    initCounters();
    initCycles();
    initChat();
    initSearch();
    initDonate();
    initWeb();
    initReleases();
  });
})();
