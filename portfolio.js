(() => {
  "use strict";
  const twoDigits = n => String(n).padStart(2, "0");
  const projects = (window.PORTFOLIO_PROJECTS || []).map((project, i) => ({
    ...project, number: twoDigits(i + 1), phase: Math.round(8 * i / window.PORTFOLIO_PROJECTS.length)
  }));
  document.documentElement.classList.add("js");

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"})[char]);
  const projectUrl = slug => `work.html?project=${encodeURIComponent(slug)}`;
  function setupMotion() {
    const button = document.querySelector("#motion");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let paused = false;
    try { paused = sessionStorage.getItem("pause-motion") === "yes"; } catch {}
    function apply() {
      const still = paused || reduced.matches;
      const anchor = document.querySelector("#work");
      const before = anchor?.getBoundingClientRect().top;
      document.documentElement.classList.toggle("paused", still);
      if (anchor && before < innerHeight - 1) {
        scrollTo({top:anchor.offsetTop - before,behavior:"instant"});
      } else if (anchor && still && scrollY < anchor.offsetTop) {
        scrollTo({top:0,behavior:"instant"});
      }
      window.lunar.refresh();
      if (!button) return;
      button.hidden = reduced.matches;
      button.textContent = paused ? "Resume motion" : "Pause motion";
      button.setAttribute("aria-pressed", String(paused));
    }
    button?.addEventListener("click", () => {
      paused = !paused;
      try { sessionStorage.setItem("pause-motion", paused ? "yes" : "no"); } catch {}
      apply();
    });
    reduced.addEventListener("change", apply);
    apply();
  }

  function setupNav() {
    const button = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".site-nav");
    if (!button || !nav) return;
    const close = () => { nav.classList.remove("is-open"); button.setAttribute("aria-expanded", "false"); button.setAttribute("aria-label", "Open menu"); };
    button.addEventListener("click", () => {
      const open = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", open);
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    nav.querySelectorAll("a").forEach(link => link.addEventListener("click", close));
    document.addEventListener("keydown", event => { if (event.key === "Escape") close(); });
    matchMedia("(min-width: 801px)").addEventListener("change", close);
  }

  function sculpture(project, context) {
    return `<canvas aria-hidden="true" data-edition="${project.artwork}" class="sculpture ${context}"></canvas>`;
  }

  function card(project) {
    const visual = `<img src="${escapeHtml(project.image)}" alt="${escapeHtml(project.imageAlt)}" loading="lazy">`;
    return `<article class="project-card reveal" data-reveal="rise" data-category="${escapeHtml(project.category)}">
      <a class="project-card-link" href="${projectUrl(project.slug)}" aria-label="View ${escapeHtml(project.title)} project">
        <div class="project-image" data-accent="${escapeHtml(project.accent)}" data-edition-id="${project.artwork}">
          <div class="work-sample" id="sample-${project.number}">${visual}</div>
          ${sculpture(project,"cover-art")}
          <span class="project-image-tag">${window.lunar.phase(project.phase)}<span>${escapeHtml(project.format)}</span></span>
          <span class="work-caption">${escapeHtml(project.caption)}</span>
          <span class="project-arrow" aria-hidden="true">↗</span>
        </div>
        <div class="project-meta"><span>${escapeHtml(project.number)} / ${escapeHtml(project.type)}</span><span>${escapeHtml(project.year)}</span></div>
        <h3>${escapeHtml(project.title)}</h3><p>${escapeHtml(project.subtitle)}</p>
      </a>
      <button class="peek" type="button" aria-pressed="false" aria-controls="sample-${project.number}" aria-label="Preview ${escapeHtml(project.title)}" data-name="${escapeHtml(project.title)}"><span>Preview</span></button>
    </article>`;
  }

  function renderHome() {
    const grid = document.querySelector("#project-grid");
    if (!grid) return;
    const count = document.querySelector("#work-count");
    const buttons = [...document.querySelectorAll(".filter-button")];
    grid.parentElement.querySelector(".filter-button[data-filter='All'] span").textContent = twoDigits(projects.length);
    let active = "All";
    grid.addEventListener("click",event=>{
      const button=event.target.closest(".peek");
      if(!button)return;
      const show=button.parentElement.classList.toggle("previewing");
      button.setAttribute("aria-pressed",String(show));
      button.firstElementChild.textContent=show?"Close":"Preview";
      button.setAttribute("aria-label",(show?"Close preview of ":"Preview ")+button.dataset.name);
      window.lunar.refresh();
    });
    grid.addEventListener("keydown",event=>{
      if(event.key==="Escape") event.target.closest(".previewing")?.querySelector(".peek").click();
    });
    function update() {
      const shown = active === "All" ? projects : projects.filter(project => project.category === active);
      grid.innerHTML = shown.map(card).join("");
      if (count) count.textContent = `SHOWING ${twoDigits(shown.length)} / ${twoDigits(projects.length)}`;
      buttons.forEach(button => {
        const selected = button.dataset.filter === active;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      window.lunar.setScenes();
    }
    buttons.forEach(button => button.addEventListener("click", () => { if (active === button.dataset.filter) return;
      active = button.dataset.filter;
      window.lunar.swap(grid, update); }));
    update();
  }

  function renderWork() {
    const root = document.querySelector("#project-content");
    if (!root) return;
    const slug = new URLSearchParams(location.search).get("project");
    const index = projects.findIndex(project => project.slug === slug || project.aliases?.includes(slug));
    if (!slug) { location.replace("index.html#work"); return; }
    if (index < 0) {
      document.title = "Project not found — Jiayue Zhang";
      root.innerHTML = `<div class="section-pad not-found"><p class="eyebrow">PROJECT NOT FOUND</p><h1>Lost in the work?</h1><a class="button button-dark" href="index.html#work">Browse projects <span>↗</span></a></div>`;
      return;
    }
    const project = projects[index];
    const next = projects[(index + 1) % projects.length];
    document.title = `${project.title} — Jiayue Zhang`;
    const visual = `<img src="${escapeHtml(project.image)}" alt="${escapeHtml(project.imageAlt)}">`;
    const links = [
      project.policy ? `<a class="button button-dark" href="${escapeHtml(project.policy)}" target="_blank" rel="noopener noreferrer">Read board proposal (PDF) <span>↗</span></a>` : "",
      project.video ? '<a class="button button-dark" href="#film">Watch the film <span>↓</span></a>' : "",
      project.link ? `<a class="button button-dark" href="${escapeHtml(project.link)}" target="_blank" rel="noopener noreferrer">Visit live project <span>↗</span></a>` : "",
      project.repo ? `<a class="button button-lime" href="${escapeHtml(project.repo)}" target="_blank" rel="noopener noreferrer">View repository <span>↗</span></a>` : ""
    ].filter(Boolean).join("");
    root.innerHTML = `
      <section class="detail-hero section-pad" data-accent="${escapeHtml(project.accent)}">
        <button type="button" class="hero-piece" data-edition-id="${project.artwork}" aria-haspopup="dialog" aria-label="See full project preview">${sculpture(project,"title-art")}<div class="work-sample">${visual}</div><span class="work-caption">${escapeHtml(project.caption)}</span><span class="zoom-cue">${project.video ? "View poster" : project.policy || project.slug==="an1-presentation" ? "View slides" : project.slug==="inventory-research" ? "Read first page" : "Preview"} ↗</span></button>
        <a class="back-link" href="index.html#work"><span aria-hidden="true">←</span> All work</a>
        <div class="detail-label-row"><span>${window.lunar.phase(project.phase)} ${escapeHtml(project.number)} / SELECTED WORK</span><span>${escapeHtml(project.category)} · ${escapeHtml(project.year)}</span></div>
        <h1>${escapeHtml(project.title.split(" ").slice(0,-1).join(" "))} <em>${escapeHtml(project.title.split(" ").slice(-1)[0])}</em></h1>
        <p class="detail-subtitle">${escapeHtml(project.subtitle)}</p><a class="case-jump" href="#example">${escapeHtml(project.exhibit[0])} <span>↓</span></a>
      </section>
      <dialog id="artifact" aria-label="Full project preview"><div class="artifact-tools"><a href="${escapeHtml(project.image)}" target="_blank" rel="noopener noreferrer">Open full image ↗</a><button type="button" class="dismiss">Close ×</button></div><div class="detail-visual-frame" data-accent="${escapeHtml(project.accent)}">${visual}</div></dialog>
      <section class="detail-overview section-pad"><div class="reveal" data-reveal="rise"><p class="eyebrow">THE OVERVIEW</p><h2>${escapeHtml(project.question)}</h2><p>${escapeHtml(project.summary)}</p><h3>My contribution</h3><p>${escapeHtml(project.role)}</p></div><aside class="detail-aside reveal" data-reveal="wipe" aria-label="Project facts"><div class="detail-aside-row"><span>FORMAT</span><strong>${escapeHtml(project.format)}</strong></div><div class="detail-aside-row"><span>YEAR</span><strong>${escapeHtml(project.year)}</strong></div><div class="detail-aside-row"><span>TOOLS &amp; SOURCES</span><strong>${escapeHtml(project.tools)}</strong></div>${links ? `<div class="detail-links">${links}</div>` : ""}</aside></section>
      <section class="example section-pad" id="example" aria-labelledby="example-title">
        <div class="example-intro"><p class="eyebrow">WORK SAMPLE / ${project.number}</p><h2 id="example-title">${escapeHtml(project.exhibit[0])}</h2><p>${escapeHtml(project.exhibit[1])}</p></div>
        <div class="lab"></div>
        <p class="source-note">${escapeHtml(project.exhibit[2])}</p>
      </section>
      <section class="detail-story section-pad">
        <div class="detail-story-head reveal" data-reveal="rise"><p class="eyebrow">INSIDE THE PROJECT</p><h2>How it<br>came together<span style="color:var(--orange)">.</span></h2></div>
        <div class="detail-story-grid">
          ${project.story.map(([heading, text], i) => `
            <div class="story-block reveal" data-reveal="tilt">
              <span class="story-no">${twoDigits(i+1)} / ${["CONTEXT","METHOD","TAKEAWAY"][i]}</span>
              <h3>${escapeHtml(heading)}</h3><p>${escapeHtml(text)}</p>
            </div>`).join("")}
        </div>
        <div class="detail-stat-band reveal" data-reveal="wipe">${project.details.map(detail => `<div>${escapeHtml(detail)}</div>`).join("")}</div>
        <details class="case-note"><summary>${escapeHtml(project.note[0])}</summary><p>${escapeHtml(project.note[1])}</p></details>
        ${project.video ? `<div id="film" class="detail-video">
          <p class="eyebrow">FORGE / PROJECT FILM</p>
          <video controls playsinline preload="none" aria-label="FORGE prototype demonstration" poster="${escapeHtml(project.videoPoster)}">
            <source src="${escapeHtml(project.video)}" type="video/mp4">Your browser cannot play this video.
          </video>
          <details class="case-note"><summary>Read the film summary</summary><p>FORGE looks up the original camera specifications and shows where the masses came from. A calculator subtracts 0.85 kg from 1.30 kg. The second question asks how the extra 450 grams affect endurance. The team has a baseline test for the first configuration only. The film closes by explaining what evidence is missing before a flight-time change can be calculated.</p></details>
        </div>` : ""}
      </section>
      <section class="detail-credit section-pad"><p class="eyebrow">CREDIT & CONTEXT</p><p>${escapeHtml(project.credit)}</p></section>
      <a class="detail-next section-pad" href="${projectUrl(next.slug)}"><span><span>NEXT PROJECT / ${escapeHtml(next.number)}</span><strong>${escapeHtml(next.title)}</strong></span>${sculpture(next,"next-art")}<span class="next-arrow" aria-hidden="true">→</span></a>`;
    window.mountExhibit(project.slug, root.querySelector('.lab'));
    const preview=root.querySelector('#artifact');
    const opener=root.querySelector('.hero-piece');
    opener.addEventListener('click',()=>{
      preview.showModal();
      preview.querySelector(".dismiss").focus();
      document.documentElement.classList.add('viewing');
      window.lunar.refresh();
    });
    preview.querySelector('.dismiss').addEventListener('click',()=>preview.close());
    preview.addEventListener('click',e=>{if(e.target===preview)preview.close();});
    preview.addEventListener('close',()=>{
      document.documentElement.classList.remove('viewing');
      opener.focus({preventScroll:true});
    });
    root.querySelectorAll(".detail-visual-frame, .story-block").forEach((block,i)=>{
      const canvas=document.createElement("canvas");
      canvas.className=i?"story-curve":"frame-curve";
      canvas.setAttribute("aria-hidden","true");
      block.prepend(canvas);
    });

  }

  setupMotion();
  setupNav();
  if (document.body.dataset.page === "home") renderHome();
  if (document.body.dataset.page === "work") renderWork();
  window.lunar.start();
})();
