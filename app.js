(function(){
  "use strict";
  const D = window.STAR_DATA;
  const all = D.repos;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fmt = n => n >= 1000 ? (n/1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/,"") + "k" : String(n);

  const LANG_COLORS = {
    Python:"#3572A5", TypeScript:"#3178c6", JavaScript:"#f1e05a", Rust:"#dea584",
    Kotlin:"#A97BFF", Go:"#00ADD8", Shell:"#89e051", "C++":"#f34b7d", C:"#555555",
    Java:"#b07219", "Jupyter Notebook":"#DA5B0B", "C#":"#178600", Dart:"#00B4AB",
    Swift:"#F05138", PHP:"#4F5D95", Ruby:"#701516", HTML:"#e34c26", CSS:"#563d7c",
    Markdown:"#083fa1", Zig:"#ec915c", Lua:"#000080", Svelte:"#ff3e00", Lean:"#9d3e9c"
  };
  const dot = l => `<span class="dot" style="background:${LANG_COLORS[l] || "#6b7a90"}"></span>`;

  const state = { view:"table", cat:"", lang:"", field:"stars", dir:-1, q:"", limit:200 };
  const SORT_PRESETS = {
    stars:["stars",-1], recent:["pushed",-1], least:["stars",1], name:["name",1]
  };

  // Populate stats
  const catCounts = {};
  all.forEach(r => catCounts[r.c] = (catCounts[r.c]||0)+1);
  $("stats").innerHTML = [
    [D.total.toLocaleString(),"repos"],
    [D.categories.length,"categories"],
    [D.languages.length,"languages"],
    [(D.stars/1e6).toFixed(1)+"m","total stars"]
  ].map(([b,s]) => `<div class="stat"><b>${b}</b><span>${s}</span></div>`).join("");

  $("sync").textContent = "Synced " + D.synced + " · showing " + D.total.toLocaleString() + " repos";

  // Language filter
  $("language").innerHTML = '<option value="">All languages</option>' + D.languages.map(l =>
    `<option value="${esc(l)}">${esc(l)}</option>`).join("");

  // Category chips
  function renderChips(){
    const cats = ["All"].concat(D.categories);
    $("chips").innerHTML = cats.map(c => {
      const val = c === "All" ? "" : c;
      const n = c === "All" ? D.total : catCounts[c];
      return `<button class="chip ${state.cat===val?"active":""}" data-cat="${esc(val)}">${esc(c)}<span class="num">${n}</span></button>`;
    }).join("");
  }
  renderChips();

  function filtered(){
    const q = state.q;
    const out = all.filter(r => {
      if(state.cat && r.c !== state.cat) return false;
      if(state.lang && r.l !== state.lang) return false;
      if(q){
        const hay = (r.n + " " + r.d + " " + r.l + " " + r.t.join(" ")).toLowerCase();
        if(hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    const f = state.field, dir = state.dir;
    out.sort((a,b) => {
      let av, bv;
      switch(f){
        case "stars": av=a.s; bv=b.s; break;
        case "forks": av=a.f; bv=b.f; break;
        case "pushed": av=a.p; bv=b.p; break;
        case "name": av=a.n.toLowerCase(); bv=b.n.toLowerCase(); break;
        case "category": av=a.c; bv=b.c; break;
        case "language": av=a.l; bv=b.l; break;
        default: av=a.s; bv=b.s;
      }
      if(av < bv) return -dir;
      if(av > bv) return dir;
      return 0;
    });
    return out;
  }

  function topicTags(r){
    return (r.t||[]).slice(0,4).map(t => `<span class="topic">${esc(t)}</span>`).join("");
  }

  function repoCell(r){
    const owner = r.o ? `<span class="repo-owner">${esc(r.o)} / </span>` : "";
    return `<div class="repo-cell">${owner}<a class="repo-name" href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.n.split("/").pop())}</a>${r.a?'<span class="archived">archived</span>':""}</div>`;
  }

  function renderTable(list){
    const cols = [
      ["category","Category"], ["language","Language"],
      ["stars","Stars"], ["forks","Forks"], ["pushed","Pushed"]
    ];
    const nameArrow = state.field==="name" ? (state.dir<0?" ▼":" ▲") : "";
    const head = `<thead><tr><th data-field="name">Repository<span class="arrow">${nameArrow}</span></th><th>Description / Topics</th><th>Use when</th>` +
      cols.map(([f,label]) => {
        const ar = state.field===f ? (state.dir<0?" ▼":" ▲") : "";
        return `<th data-field="${f}">${label}<span class="arrow">${ar}</span></th>`;
      }).join("") + `</tr></thead>`;
    const rows = list.slice(0,state.limit).map(r => `<tr>
      <td>${repoCell(r)}</td>
      <td class="desc">${esc(r.d||"—")}<div>${topicTags(r)}</div></td>
      <td class="use">${esc(r.w)}</td>
      <td class="lang">${dot(r.l)}${esc(r.l)}</td>
      <td>${esc(r.c)}</td>
      <td class="num">${fmt(r.s)}</td>
      <td class="num">${fmt(r.f)}</td>
      <td class="num">${esc(r.p||"—")}</td>
    </tr>`).join("");
    $("content").innerHTML = `<div class="table-wrap"><table>${head}<tbody>${rows}</tbody></table></div>`;
  }

  function renderCards(list){
    const cards = list.slice(0,state.limit).map(r => `<article class="card">
      <div><span class="cat-tag">${esc(r.c)}</span></div>
      <h3>${repoCell(r)}</h3>
      <div class="card-desc">${esc(r.d||"No description")}</div>
      <div class="use">${esc(r.w)}</div>
      <div class="card-meta"><span>${dot(r.l)} ${esc(r.l)}</span><span>★ ${fmt(r.s)}</span><span>⑂ ${fmt(r.f)}</span><span>${esc(r.p||"")}</span></div>
      <div>${topicTags(r)}</div>
    </article>`).join("");
    $("content").innerHTML = `<div class="cards">${cards}</div>`;
  }

  function renderGrouped(list){
    const by = {};
    list.forEach(r => (by[r.c] = by[r.c] || []).push(r));
    const html = D.categories.filter(c => by[c]).map(c => {
      const items = by[c];
      const shown = items.slice(0,state.limit);
      const cards = shown.map(r => `<article class="card">
        <h3>${repoCell(r)}</h3>
        <div class="card-desc">${esc(r.d||"No description")}</div>
        <div class="use">${esc(r.w)}</div>
        <div class="card-meta"><span>${dot(r.l)} ${esc(r.l)}</span><span>★ ${fmt(r.s)}</span><span>${esc(r.p||"")}</span></div>
      </article>`).join("");
      return `<section class="group"><div class="group-head"><h2>${esc(c)}</h2><span class="gnum">${items.length} repos</span></div><div class="cards">${cards}</div></section>`;
    }).join("");
    $("content").innerHTML = html;
  }

  function render(){
    const list = filtered();
    $("count").textContent = list.length.toLocaleString() + " result" + (list.length===1?"":"s");
    if(!list.length){
      $("content").innerHTML = `<div class="empty">No repos match those filters. Try clearing the search or picking another category.</div>`;
      $("more").hidden = true;
      return;
    }
    if(state.view === "table") renderTable(list);
    else if(state.view === "cards") renderCards(list);
    else renderGrouped(list);

    const groupCounts = list.reduce((a,r) => (a[r.c]=(a[r.c]||0)+1, a), {});
    const truncated = state.view === "grouped"
      ? Object.values(groupCounts).some(n => n > state.limit)
      : list.length > state.limit;
    $("more").hidden = !truncated;
    if(truncated) $("more").textContent = "Load more ▾ (" + (state.view === "grouped" ? state.limit + " per group" : Math.min(state.limit,list.length) + " of " + list.length) + ")";
  }

  // Events
  let t;
  $("search").addEventListener("input", e => {
    clearTimeout(t);
    t = setTimeout(() => { state.q = e.target.value.trim().toLowerCase(); state.limit = 200; render(); }, 120);
  });
  $("clear").addEventListener("click", () => { $("search").value=""; state.q=""; state.limit=200; render(); });
  $("language").addEventListener("change", e => { state.lang=e.target.value; state.limit=200; render(); });
  $("sort").addEventListener("change", e => {
    const p = SORT_PRESETS[e.target.value];
    if(p){ state.field=p[0]; state.dir=p[1]; render(); }
  });
  $("chips").addEventListener("click", e => {
    const b = e.target.closest(".chip"); if(!b) return;
    state.cat = b.dataset.cat; state.limit=200; renderChips(); render();
  });
  document.querySelectorAll(".view-toggle button").forEach(b => {
    b.addEventListener("click", () => {
      document.querySelectorAll(".view-toggle button").forEach(x => x.classList.remove("active"));
      b.classList.add("active");
      state.view = b.dataset.view; state.limit=200; render();
    });
  });
  $("content").addEventListener("click", e => {
    const th = e.target.closest("th[data-field]"); if(!th) return;
    const f = th.dataset.field;
    if(state.field === f) state.dir *= -1;
    else { state.field = f; state.dir = f === "name" || f === "category" || f === "language" ? 1 : -1; }
    render();
  });
  $("more").addEventListener("click", () => { state.limit += 200; render(); });

  render();
})();
