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
    const [cover,alt] = project.pages[project.start];
    const visual = `<img src="${cover}" alt="${escapeHtml(alt)}" loading="lazy">`;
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
    // A scroll alone must not open the preview under a stationary pointer.
    grid.addEventListener('pointermove', event=>{
      if(event.pointerType==='touch')return;
      const region=event.target.closest('.project-image');
      if(region && !region.classList.contains('pointed')){
        region.classList.add('pointed');
        region.addEventListener('pointerleave',()=>{
          region.classList.remove('pointed');
          window.lunar.refresh();
        },{once:true});
        window.lunar.refresh();
      }
    });
    grid.addEventListener('focusout',()=>window.lunar.refresh());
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

  function gallery(project) {
    const {pages,video,transcript,pair,guide} = project;
    const mark = i => video && !i ? '▶' : twoDigits(i+1);
    const steps = pages.length > 1 ? `<div class="page-controls">
      <button type="button" data-step="-1" aria-label="Previous item">←</button>
      <span class="page-count"></span>
      <button type="button" data-step="1" aria-label="Next item">→</button>
    </div>` : "";
    return `
      <div class="originals" data-source="${project.slug}" role="region" aria-label="Project materials" ${video?'id="film"':''}>
        <div class="source-heading"><span>${escapeHtml(project.collection)}</span>${steps}</div>
        <div class="source-stage">
          ${video ? `<video controls playsinline preload="metadata" aria-label="FORGE demonstration with English narration and open captions" poster="${pages[0][0]}" ></video>` : ""}
          <button type="button" class="source-open" aria-haspopup="dialog" aria-label="Enlarge original" hidden><img alt=""></button>
        </div>
        <div class="source-caption">
          <div aria-live="polite" aria-atomic="true"><h2></h2><p></p></div>
          <button class="enlarge" type="button" aria-haspopup="dialog">Enlarge ↗</button>
        </div>
        ${pages.length > 1 ? `<div class="filmstrip" aria-label="Choose a page">${pages.map(([src,name],i)=>`<button type="button" data-page-index="${i}" aria-label="${i+1}. ${escapeHtml(name)}" title="${escapeHtml(name)}"><img src="${src}" loading="lazy" alt=""><span>${mark(i)}</span></button>`).join("")}</div>` : ""}
        ${video ? `<details class="transcript"><summary>Read the transcript</summary>${transcript.map(([time,line])=>`<p><button type="button" data-time="${time}" aria-label="Play from ${Math.floor(time)} seconds">${Math.floor(time/60)}:${twoDigits(Math.floor(time%60))}</button> ${escapeHtml(line)}</p>`).join("")}</details>` : ""}
        ${project.deck ? `<div class="source-files"><a href="${project.deck}" target="_blank" rel="noopener">Open all six slides (PDF) ↗</a></div>` : ""}
        ${pair ? `<table class="raw-pair">
          <caption>Original CSV excerpt · Item 101632 · Q1 · CV</caption>
          <thead><tr><th>Store</th><th>Price ($)</th><th>Sales ($)</th><th>Cases</th></tr></thead>
          <tbody><tr><td>City</td><td>2.19</td><td>2742.86</td><td>158</td></tr><tr><td>Rural</td><td>2.25</td><td>2742.86</td><td>158</td></tr></tbody>
        </table>
        <div class="source-files"><a href="${pair}" download>Source rows (CSV) ↓</a><a href="${project.distribution}" download>Price gaps (CSV) ↓</a><a href="${guide}" target="_blank" rel="noopener">Data notes ↗</a></div>` : ""}
      </div>
      <dialog id="reader" aria-label="Enlarged project work">
        <div class="reader-bar">${steps}<button type="button" data-music>Play music</button><button type="button" class="size-toggle" aria-pressed="false">Zoom in</button><a target="_blank" rel="noopener">Original ↗</a><button type="button" class="dismiss">Close ×</button></div>
        <div class="reader-sheet" tabindex="0" aria-label="Image viewport"><img alt=""></div>
        <p aria-live="polite" class="reader-title"></p>
      </dialog>`;
  }

  function mountGallery(root, project) {
    const {pages} = project;
    const find = selector => root.querySelector(selector);
    const modal = find('#reader'), sheet = find('.reader-sheet'), zoom = find('.size-toggle');
    const opener = find('.source-open'), video = find('.source-stage video');
    const tabs = [...root.querySelectorAll('[data-page-index]')];
    // The local preview server returns 200 even for byte ranges. A local blob
    // keeps transcript jumps and scrubbing available in that environment.
    if(video) {
      if(['localhost','127.0.0.1','[::1]'].includes(location.hostname)) {
        fetch(project.video).then(r=>{
          if(!r.ok) throw new Error('Video unavailable');
          return r.blob();
        }).then(blob=>{video.src=URL.createObjectURL(blob);})
          .catch(()=>{video.src=project.video;});
      } else video.src=project.video;
    }
    let index = matchMedia('(max-width:600px)').matches ? (project.mobileStart ?? project.start) : project.start;
    function resize(large) {
      sheet.classList.toggle('large',large);
      zoom.textContent = large ? 'Fit' : 'Zoom in';
      zoom.setAttribute('aria-pressed',String(large));
      sheet.scrollTo(0,0);
    }
    function display(i) {
      index = (i+pages.length)%pages.length;
      const [src,name,caption] = pages[index];
      const film = !!video && index===0;
      opener.classList.toggle('page-preview', /\/(paper-|poster-|life-expression|life-practice)/.test(src));
      opener.classList.toggle('phone-preview', src.includes('/phone-'));
      if(video) {
        if(!film) video.pause();
        video.hidden = find('.transcript').hidden = !film;
      }
      opener.hidden = find('.enlarge').hidden = film;
      find('.source-caption h2').textContent = name;
      find('.source-caption p').textContent = caption;
      root.querySelectorAll('.page-count').forEach(el=>el.textContent=twoDigits(index+1)+' / '+twoDigits(pages.length));
      tabs.forEach((tab,j)=>tab.setAttribute('aria-current',String(j===index)));
      if(tabs.length) {
        const tab=tabs[index],strip=tab.parentElement;
        if(tab.offsetLeft < strip.scrollLeft || tab.offsetLeft+tab.offsetWidth > strip.scrollLeft+strip.clientWidth)
          strip.scrollLeft=tab.offsetLeft-(strip.clientWidth-tab.offsetWidth)/2;
      }
      if(film) {
        if(modal.open) {modal.close();video.focus({preventScroll:true});}
        return;
      }
      for(const img of [opener.firstElementChild,sheet.firstElementChild]) {
        img.src=src;
        img.alt=name+' — '+caption;
      }
      find('.reader-bar a').href=src;
      find('.reader-title').textContent=name;
      opener.scrollTop=0;
      resize(false);
    }
    function open() {
      modal.showModal();
      document.documentElement.classList.add('viewing');
      find('.dismiss').focus({preventScroll:true});
    }
    opener.onclick=find('.enlarge').onclick=open;
    modal.onclose=()=>{ document.documentElement.classList.remove('viewing'); resize(false); };
    find('.dismiss').onclick=()=>modal.close();
    zoom.onclick=()=>resize(!sheet.classList.contains('large'));
    sheet.querySelector('img').onclick=event=>{
      const box=event.target.getBoundingClientRect();
      const x=(event.clientX-box.left)/box.width,y=(event.clientY-box.top)/box.height;
      zoom.click();
      if(sheet.classList.contains('large')) sheet.scrollTo(x*sheet.scrollWidth-sheet.clientWidth/2,y*sheet.scrollHeight-sheet.clientHeight/2);
    };
    tabs.forEach((el,i)=>el.onclick=()=>display(i));
    root.querySelectorAll('[data-step]').forEach(btn=>btn.onclick=()=>display(index+Number(btn.dataset.step)));
    if(pages.length>1) for(const region of [modal,find('.originals')]) region.addEventListener('keydown',e=>{
      if(e.target===video || e.altKey || e.metaKey || e.ctrlKey || !['ArrowLeft','ArrowRight'].includes(e.key) || (e.target===sheet && sheet.classList.contains('large')))return;
      e.preventDefault();
      display(index+(e.key==='ArrowLeft'?-1:1));
    });
    root.querySelectorAll('[data-time]').forEach(btn=>btn.onclick=()=>{
      video.currentTime=Number(btn.dataset.time);
      video.play().catch(()=>video.focus());
      video.scrollIntoView({block:'center'});
    });
    if(video) {
      find('a[href="#film"]').onclick=()=>display(0);
      window.addEventListener('hashchange',()=>{if(location.hash==='#film')display(0)});
    }
    display(index);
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
    const links = [
      project.policy ? `<a class="button button-dark" href="${escapeHtml(project.policy)}" target="_blank" rel="noopener noreferrer">Read board proposal (PDF) <span>↗</span></a>` : "",
      project.video ? '<a class="button button-dark" href="#film">Watch the film <span>↓</span></a>' : "",
      project.link ? `<a class="button button-dark" href="${escapeHtml(project.link)}" target="_blank" rel="noopener noreferrer">Visit live project <span>↗</span></a>` : "",
      project.repo ? `<a class="button button-lime" href="${escapeHtml(project.repo)}" target="_blank" rel="noopener noreferrer">View repository <span>↗</span></a>` : ""
    ].filter(Boolean).join("");
    root.innerHTML = `
      <section class="detail-hero section-pad" data-accent="${escapeHtml(project.accent)}">
        <div class="project-intro">
        <a class="back-link" href="index.html#work"><span aria-hidden="true">←</span> All work</a>
        <div class="detail-label-row"><span>${window.lunar.phase(project.phase)} ${escapeHtml(project.number)} / SELECTED WORK</span><span>${escapeHtml(project.category)} · ${escapeHtml(project.year)}</span></div>
        <h1>${escapeHtml(project.title.split(" ").slice(0,-1).join(" "))} <em>${escapeHtml(project.title.split(" ").slice(-1)[0])}</em></h1>
        <p class="detail-subtitle">${escapeHtml(project.subtitle)}</p><a class="case-jump" href="#example">${escapeHtml(project.exhibit[0])} <span>↓</span></a>
        </div>
        ${gallery(project)}
      </section>
      <section class="detail-overview section-pad"><div class="reveal" data-reveal="rise"><p class="eyebrow">THE OVERVIEW</p><h2>${escapeHtml(project.question)}</h2><p>${escapeHtml(project.summary)}</p><h3>My contribution</h3><p>${escapeHtml(project.role)}</p></div><aside class="detail-aside reveal" data-reveal="wipe" aria-label="Project facts"><div class="detail-aside-row"><span>FORMAT</span><strong>${escapeHtml(project.format)}</strong></div><div class="detail-aside-row"><span>YEAR</span><strong>${escapeHtml(project.year)}</strong></div><div class="detail-aside-row"><span>TOOLS &amp; SOURCES</span><strong>${escapeHtml(project.tools)}</strong></div>${links ? `<div class="detail-links">${links}</div>` : ""}</aside></section>
      <section class="example section-pad" id="example" aria-labelledby="example-title">
        <div class="example-intro"><p class="eyebrow">INTERACTIVE EXAMPLE / ${project.number}</p><h2 id="example-title">${escapeHtml(project.exhibit[0])}</h2><p>${escapeHtml(project.exhibit[1])}</p></div>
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
      </section>
      <section class="detail-credit section-pad"><p class="eyebrow">CREDIT & CONTEXT</p><p>${escapeHtml(project.credit)}</p></section>
      <a class="detail-next section-pad" href="${projectUrl(next.slug)}"><span><span>NEXT PROJECT / ${escapeHtml(next.number)}</span><strong>${escapeHtml(next.title)}</strong></span>${sculpture(next,"next-art")}<span class="next-arrow" aria-hidden="true">→</span></a>`;
    window.mountExhibit(project.slug, root.querySelector('.lab'));
    mountGallery(root, project);
    root.querySelectorAll(".story-block").forEach(block=>{
      const canvas=document.createElement("canvas");
      canvas.className="story-curve";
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
