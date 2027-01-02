function renderIPOList(items, container){

  if(!items || !items.length){

    container.innerHTML =
      `<div class="empty">No IPO data available.</div>`;

    return;
  }


  container.innerHTML = items.map(item => {

    const gmp = item.gmp_value;

    const gmpClass =
      gmp === null || gmp === undefined
        ? ""
        : gmp >= 0
          ? "gmp-positive"
          : "gmp-negative";

    const currentStatus = getCurrentIPOStatus(item);

    return `

      <div class="ipo-row">

        <div>

          <button
            type="button"
            class="ipo-name company-link"
            data-company="${escapeHTML(item.company)}"
            title="Open full IPO analysis"
          >
            ${escapeHTML(currentGmpDisplayName(item.company))}
          </button>

          <div class="ipo-meta">
            ${formatIPOStatus(currentStatus)}
            · ${money(item.price)}
          </div>

        </div>


        <div class="ipo-gmp ${gmpClass}">

          ${
            gmp === null || gmp === undefined
              ? "—"
              : `${gmp >= 0 ? "+" : ""}₹${gmp}`
          }

          ${
            item.gmp_pct !== null &&
            item.gmp_pct !== undefined
              ? `<div style="font-size:9px;color:var(--muted)">
                   ${escapeHTML(item.gmp_pct)}%
                 </div>`
              : ""
          }

        </div>


        <div class="ipo-stars">
          ${
            item.gmp_rating_flames
              ? "🔥".repeat(Math.min(Number(item.gmp_rating_flames), 5))
              : "—"
          }
        </div>

      </div>

    `;

  }).join("");

  container.querySelectorAll(".company-link").forEach(button => {
    button.addEventListener("click", () => {
      openCompanyAnalysis(button.dataset.company || "");
    });
  });

}


function formatCurrentGMPDate(value){
  const date = parseIPODate(value, false);
  if(!date) return value ? escapeHTML(String(value)) : "—";
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${String(date.getDate()).padStart(2,"0")}-${months[date.getMonth()]}`;
}

function formatCurrentGMPUpdated(value){
  if(!value) return "—";
  const date = new Date(value);
  if(Number.isNaN(date.getTime())) return formatDate(value);
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${String(date.getDate()).padStart(2,"0")}-${months[date.getMonth()]} ${String(date.getHours()).padStart(2,"0")}:${String(date.getMinutes()).padStart(2,"0")}`;
}

function currentGmpDisplayName(value){
  return String(value || '?')
    .replace(/\s+/g, ' ')
    .replace(/\s*\[email protected\].*$/i, '')
    .replace(/\s+(IPO|SME)\s*[OUCAL]$/i, ' $1')
    .replace(/\s+(?:(?:NSE|BSE)\s+)?(?:SME|IPO)$/i, '')
    .trim();
}

function currentGmpCompanyKey(value){
  return String(value || '?')
    .replace(/\s+(?:BSE|NSE)\s+(?:SMEC|SMEO|SME)\s*$/i,'')
    .replace(/\s+IPOC\s*$/i,'')
    .replace(/\s+IPO\s*$/i,'')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g,' ')
    .trim();
}

function currentGmpBusiness(item){
  const direct = [item?.industry, item?.sector, item?.business, item?.business_activity, item?.business_description, item?.description]
    .map(v => String(v || '').trim())
    .find(v => v);
  if(direct) return direct;

  const key = currentGmpCompanyKey(item?.company);
  const known = {
    'a one steels': 'Iron & Steel Products',
    'sonaselection india': 'Other Textile Products',
    'nse': 'Exchange and Data Platform',
    'ss retail': 'Retail / Consumer Products',
    'hero motors': 'Automotive Components & Mobility',
    'veegaland developers': 'Real Estate & Property Development',
    'maharaja speedex india': 'Industrial & Engineering Products',
    'panchathy bharat': 'Industrial / Manufacturing Products',
    'om galaxy': 'Manufacturing & Consumer Products',
    'raksan transformers': 'Electrical Transformers & Equipment',
    'manika plastech': 'Plastic Packaging & Products',
    'century business media': 'Business Media & Events',
    'injecto polymers': 'Polymer & Plastic Products',
    'vama wovenfab': 'Textile & Woven Fabric Products',
    'shakti polytarp': 'Tarpaulin & Woven Fabric Products',
    'quanto agroworld': 'Agricultural Products & Solutions',
    'jindal supreme': 'Steel & Metal Products',
    'apana logistics': 'Logistics & Supply Chain Services',
    'pranav constructions': 'Construction & Real Estate',
    'prasol chemicals': 'Specialty Chemicals',
    'glass wall systems': 'Glass & Building Solutions',
    'kanohar electricals': 'Electrical Equipment & Components',
    'asset reconstruction': 'Asset Reconstruction & Financial Services',
    'vinod texworld': 'Textile & Fabric Products'
  };
  return known[key] || 'Business information';
}

function currentGmpStatusClass(status){
  return `status-${String(status || 'unknown').replace(/_/g,'-').toLowerCase()}`;
}

function currentGmpCategory(item){
  const explicit = [item?.category, item?.category_type, item?.market_segment, item?.segment]
    .map(v => String(v || '').trim().toLowerCase())
    .find(v => v);
  if(explicit) return explicit.includes('sme') ? 'SME' : 'MAINBOARD';

  const raw = String(item?.company || '');
  if(/\b(?:BSE|NSE)\s+(?:SMEC|SMEO|SME)\b/i.test(raw)) return 'SME';
  return 'MAINBOARD';
}

function currentGmpMerge(a,b){
  const merged = {...a};
  Object.keys(b || {}).forEach(key => {
    const value = b[key];
    const hasValue = value !== null && value !== undefined && String(value).trim() !== '';
    const oldValue = merged[key];
    const hasOld = oldValue !== null && oldValue !== undefined && String(oldValue).trim() !== '';
    if(hasValue && !hasOld) merged[key] = value;
  });
  const aTime = Date.parse(a?.fetched_at || '') || 0;
  const bTime = Date.parse(b?.fetched_at || '') || 0;
  if(bTime > aTime) merged.fetched_at = b.fetched_at;
  return merged;
}

function dedupeCurrentGmpItems(items){
  const map = new Map();
  (items || []).forEach(item => {
    const key = currentGmpCompanyKey(item?.company);
    if(!key) return;
    map.set(key, map.has(key) ? currentGmpMerge(map.get(key), item) : item);
  });
  return [...map.values()];
}

let currentGmpSourceItems = [];
let currentGmpMarketFilter = "all";


function isCurrentOffer83(item){

  if(!item || getCurrentIPOStatus(item)==="listed")
    return false;

  const close=parseIPODate(
    item.close_date,false
  );

  if(!close)return true;

  close.setHours(0,0,0,0);
  close.setDate(close.getDate()+2);

  const today=new Date();
  today.setHours(0,0,0,0);

  return today<=close;
}

function renderRecent(items){
  currentGmpSourceItems = Array.isArray(items) ? items : [];
  
  const fresh=new Map()

  for(const i of currentGmpSourceItems){

    if(!i || getCurrentIPOStatus(i)==="listed"){
        continue;
    }



    const company=String(i.company||'')
      .trim()
      .replace(/\s+(IPO|SME)\s+CT$/i,' $1')

    if(!company)continue

    const key=currentGmpCompanyKey(company)
    const old=fresh.get(key)

    if(
      !old ||
      (Date.parse(i.fetched_at)||0)>
      (Date.parse(old.fetched_at)||0)
    ){
      fresh.set(key,{...i,company})
    }
  }

  let validItems = [...fresh.values()].filter(item => {
    if(!isCurrentOffer83(item))return false;
    const price = Number(item.price);
    const hasPrice = Number.isFinite(price) && price > 0;
    const hasDate = [item.open_date,item.close_date,item.allotment_date,item.listing_date]
      .some(value => String(value || '').trim());
    const hasSize = Boolean(String(item.ipo_size || '').trim());
    const hasLot = Boolean(String(item.lot_size || '').trim());
    // Include announced/upcoming IPOs even when the price is still TBD.
    return Boolean(String(item.company || '').trim()) && (item.notice72===true || (hasDate && (hasSize || hasLot || hasPrice)));
  });

  // Upcoming IPOs have not opened yet, so subscription must never be shown
  // from stale/historical snapshots.
  validItems = validItems.map(item => {
    if(getCurrentIPOStatus(item) === "upcoming"){
      return {
        ...item,
        sub_overall: null,
        sub_qib: null,
        sub_nii: null, sub_ind: null,
        sub_retail: null
      };
    }
    return item;
  });

  if(currentGmpMarketFilter !== "all") {
    validItems = validItems.filter(item => currentGmpCategory(item) === currentGmpMarketFilter);
  }

  // Current IPO GMP is ordered by latest IPO opening date first.
  // Newer announced/opening issues appear at the top.
  validItems.sort((a,b) => { if(!!a.notice72!==!!b.notice72)return a.notice72 ? -1 : 1;
    const ao=parseIPODate(a.open_date,false), bo=parseIPODate(b.open_date,false);
    if(ao&&bo){
      const diff = bo.getTime()-ao.getTime();
      if(diff) return diff;
    }
    if(ao) return -1;
    if(bo) return 1;

    const ac=parseIPODate(a.close_date,false), bc=parseIPODate(b.close_date,false);
    if(ac&&bc){
      const diff = ac.getTime()-bc.getTime();
      if(diff) return diff;
    }
    if(ac) return -1;
    if(bc) return 1;

    return String(a.company||'').localeCompare(String(b.company||''));
  });

  

  const states823=validItems.map(
    getCurrentIPOStatus
  );

  for(const [id,state] of Object.entries({
    openCount:"open",
    upcomingCount:"upcoming",
    closingCount:"closing_soon",
    closedCount:"closed"
  })){

    const el=document.getElementById(id);

    const n=states823.filter(x=>
      x===state ||
      (
        state==="open" &&
        x==="closing_soon"
      )
    ).length;

    if(el && el.textContent!==String(n)){
        el.textContent=String(n);
    }
  }

  if(!validItems.length){

    window.rows75=new Map();


    recentTable.innerHTML='<tr><td colspan="12" class="empty">No current IPO data available.</td></tr>';
    currentGmpGrid.innerHTML='<div class="empty">No current IPO data available.</div>';
    return;
  }

  const rowData = validItems.map(item => {
    
    
    item={
      ...item,
      gmp_rating_flames:null,
      star_rating:null,
      gmp_as_of:null,
      gmp_value:null,
      gmp_pct:null
    }

    const key77=v=>currentGmpCompanyKey(v)
      .replace(/ (limited|ltd)$/,'')

    const hits=(window.feed77||[]).filter(r=>

      key77(r[0])===key77(item.company)

      &&(!r[1] ||
         !item.open_date ||
         r[1]===item.open_date)
    )

    let gmpText='\u2014'
    let pctText=''
    let why='No matching quote'

    if(hits.length===1){

      const [name,date,price,pct,fire,stamp]=hits[0]

      item.gmp_rating_flames=fire
      item.gmp_as_of=stamp

      if(
        +price>0 &&
        +price===Number(item.price) &&
        Number.isFinite(pct)
      ){

        item.gmp_pct=pct

        item.gmp_value=
            Math.round(price*pct)/100

        gmpText=
            (pct<0?'-':'')+
            '\u2248\u20b9'+
            Math.abs(item.gmp_value).toLocaleString(
                'en-IN',
                {maximumFractionDigits:2}
            )

        pctText='('+pct.toFixed(2)+'%)'

        why='InvestorGain percentage, approximate rupees | '+
            stamp.replace(/[^a-zA-Z0-9 :.-]/g,'')

      }else{

        why='Price or percentage unavailable'

      }
    }

    const gmpClass='peer73',gmpValue=null,hasGmp=false;
    const flames=Number(item.gmp_rating_flames);
    const rating=Number.isFinite(flames)&&flames>0
      ? '🔥'.repeat(Math.min(flames,5))
      : item.star_rating ? `${escapeHTML(item.star_rating)} ★` : '—';
    const price=Number(item.price);
    const priceText=item.price!=null
        && String(item.price).trim()!==''
        && Number.isFinite(price)
      ? new Intl.NumberFormat('en-IN',{maximumFractionDigits:2}).format(price) : 'TBD';
    const subscription=item.sub_overall!==null&&item.sub_overall!==undefined&&String(item.sub_overall).trim()!==''
      ? `${escapeHTML(item.sub_overall)}x` : '—';
    const company=escapeHTML(currentGmpDisplayName(item.company||'—'));
    const categoryLabel=currentGmpCategory(item);
    const businessLabel=currentGmpBusiness(item);
    const marketClass=categoryLabel === 'SME' ? 'market-sme' : 'market-mainboard';
    const statusClass=currentGmpStatusClass(getCurrentIPOStatus(item));
    const openText=formatCurrentGMPDate(item.open_date);
    const closeText=formatCurrentGMPDate(item.close_date);
    
const period = (() => {
    const pattern = /^(\d{1,2})[-\s]+([A-Za-z]{3})$/;
    const a = openText.match(pattern);
    const b = closeText.match(pattern);

    if (!a || !b) {
        return openText + " \u2192 " + closeText;
    }

    if (a[2].toLowerCase() === b[2].toLowerCase()) {
        return a[1] + "\u2013" + b[1] + " " + b[2];
    }

    return a[1] + " " + a[2] + "\u2013" +
           b[1] + " " + b[2];
})();

    const boa=formatCurrentGMPDate(item.allotment_date);
    const listing=formatCurrentGMPDate(item.listing_date);
    const updated=currentGmpISTTimestamp(item.fetched_at);
    const anchor=item.anchor===true ? '<span class="anchor-yes" title="Anchor participation">✓</span>' : '—';
    const statusLabel=String(getCurrentIPOStatus(item)||'').replaceAll('_',' ');
    return {why,item,gmpValue,hasGmp,gmpClass,rating,priceText,subscription,company,categoryLabel,businessLabel,marketClass,statusClass,gmpText,pctText,openText,closeText,period,boa,listing,updated,anchor,statusLabel};
  });

  
    window.rows75=new Map(
        rowData.map(d=>[d.item.company,d])
    );

    recentTable.innerHTML = rowData.map(d => `
      <tr>
        <td class="name-col">
          <button type="button" class="company-cell company-link" data-company="${escapeHTML(d.item.company||'')}" title="Open full IPO analysis">${d.company}</button>
          <div class="current-gmp-badges">
            <span class="current-gmp-badge ${d.marketClass}">${d.categoryLabel}</span>
            <span class="current-gmp-badge ${d.statusClass}">${escapeHTML(d.statusLabel || 'Unknown')}</span>
          </div>
          <span class="current-gmp-business">${escapeHTML(d.businessLabel)}</span>
        </td>
        <td class="gmp-cell ${d.gmpClass}" title="${d.why}">${d.gmpText} ${d.pctText ? `<span class="gmp-pct">${d.pctText}</span>` : ''}</td>
        <td class="rating">${d.rating}</td>
        <td class="num-col">${d.subscription}</td>
        <td class="num-col">${d.priceText}</td>
        <td>${plain(d.item.ipo_size||'—')}</td>
        <td class="num-col">${plain(d.item.lot_size||'—')}</td>
        <td class="date-cell">${d.period}</td>
        <td class="date-cell">${d.boa}</td>
        <td class="date-cell">${d.listing}</td>
        <td class="date-cell">${d.updated}</td>
        <td class="num-col">${d.anchor}</td>
      </tr>`).join('');

  currentGmpGrid.innerHTML = rowData.map(d => `
    <article class="current-gmp-card">
      <div class="current-gmp-card-head">
        <div class="current-gmp-card-name">
          <button type="button" class="company-link" data-company="${escapeHTML(d.item.company||'')}" title="Open full IPO analysis">${d.company} ↗</button>
          <div class="current-gmp-badges">
            <span class="current-gmp-badge ${d.marketClass}">${d.categoryLabel}</span>
            <span class="current-gmp-badge ${d.statusClass}">${escapeHTML(d.statusLabel || 'Unknown')}</span>
          </div>
          <span class="current-gmp-card-business">${escapeHTML(d.businessLabel)}</span>
        </div>
        <div class="current-gmp-card-status">${escapeHTML(d.statusLabel || 'tracked')}</div>
      </div>
      <div class="current-gmp-main">
        <div class="current-gmp-metric"><span class="current-gmp-label">GMP</span><div class="current-gmp-value ${d.gmpClass}" title="${d.why}">${d.gmpText} ${d.pctText ? `<span class="current-gmp-subtle">${d.pctText}</span>` : ''}</div></div>
        <div class="current-gmp-metric"><span class="current-gmp-label">Rating</span><div class="current-gmp-value">${d.rating}</div></div>
        <div class="current-gmp-metric"><span class="current-gmp-label">Subscription</span><div class="current-gmp-value">${d.subscription}</div></div>
        <div class="current-gmp-metric"><span class="current-gmp-label">Price (₹)</span><div class="current-gmp-value">${d.priceText}</div></div>
        <div class="current-gmp-metric"><span class="current-gmp-label">IPO Size</span><div class="current-gmp-value">${plain(d.item.ipo_size||'—')}</div></div>
        <div class="current-gmp-metric"><span class="current-gmp-label">Lot</span><div class="current-gmp-value">${plain(d.item.lot_size||'—')}</div></div>
        <div class="current-gmp-metric"><span class="current-gmp-label">Open → Close</span><div class="current-gmp-value">${d.period}</div></div>
        <div class="current-gmp-metric"><span class="current-gmp-label">BoA</span><div class="current-gmp-value">${d.boa}</div></div>
        <div class="current-gmp-metric"><span class="current-gmp-label">Listing</span><div class="current-gmp-value">${d.listing}</div></div>
      </div>
      <div class="current-gmp-card-footer"><span>Updated <strong>${d.updated}</strong></span><span>Anchor <strong>${d.anchor}</strong></span></div>
    </article>`).join('');

  document.querySelectorAll('.company-link').forEach(button => {
    button.addEventListener('click', () => openCompanyAnalysis(button.dataset.company || ''));
  });
}

function setCurrentGmpView(view){
  const showGrid=view==='grid';
  currentGmpGrid.hidden=!showGrid;
  currentGmpTableView.hidden=showGrid;
  gridViewBtn.classList.toggle('active',showGrid);
  tableViewBtn.classList.toggle('active',!showGrid);
}

gridViewBtn.addEventListener('click',()=>setCurrentGmpView('grid'));
tableViewBtn.addEventListener('click',()=>setCurrentGmpView('table'));
setCurrentGmpView('table');

function setCurrentGmpMarketFilter(filter){
  currentGmpMarketFilter = filter;
  document.getElementById("allMarketBtn")?.classList.toggle("active", filter === "all");
  document.getElementById("mainboardMarketBtn")?.classList.toggle("active", filter === "MAINBOARD");
  document.getElementById("smeMarketBtn")?.classList.toggle("active", filter === "SME");
  renderRecent(currentGmpSourceItems);
}

document.getElementById("allMarketBtn")?.addEventListener("click",()=>setCurrentGmpMarketFilter("all"));
document.getElementById("mainboardMarketBtn")?.addEventListener("click",()=>setCurrentGmpMarketFilter("MAINBOARD"));
document.getElementById("smeMarketBtn")?.addEventListener("click",()=>setCurrentGmpMarketFilter("SME"));




// V7 INTERACTIVE MARKET EXPLORER

(function () {

    let query = "";
    let category = "all";
    let status = "all";
    let compact = true;
    let sortIndex = -1;
    let ascending = true;
    let scheduled = false;

    function findTable() {

        return Array.from(
            document.querySelectorAll("table")
        ).find(table => {

            const headers = Array.from(
                table.querySelectorAll("thead th")
            ).map(th =>
                th.textContent.trim().toLowerCase()
            );

            return headers.some(x => x === "name") &&
                headers.some(x => x === "gmp") &&
                headers.some(x => x.includes("listing"));
        });
    }

    function make(tag, text) {

        const node = document.createElement(tag);

        if (text !== undefined) {
            node.textContent = text;
        }

        return node;
    }

    function numeric(text) {

        const match = text.replace(/,/g, "")
            .match(/[-+]?\d+(?:\.\d+)?/);

        return match ? Number(match[0]) : null;
    }

    function applyFilters() {

        const table = findTable();

        if (!table || !table.tBodies.length) return;

        const body = table.tBodies[0];
        const rows = Array.from(body.rows).filter(row => row.cells.length > 1);

        let visible = 0;

        rows.forEach(row => {

            const name = (
                row.cells[0]?.textContent || ""
            ).toLowerCase();

            const text = row.textContent.toLowerCase();

            const categoryMatch =
                category === "all" ||
                name.includes(category);

            
const statusMatch = (() => {

    if (status === "all") return true;

    const badge = row.querySelector(
        ".current-gmp-badge[class*='status-']"
    );

    if (!badge) return false;

    const state = Array.from(badge.classList)
        .find(name => name.startsWith("status-"))
        ?.replace("status-", "")
        .replaceAll("-", "_");

    if (status === "open") {
        return state === "open" ||
               state === "closing_soon";
    }

    return state === status;

})();


            const searchMatch = text.includes(query);

            const show = categoryMatch &&
                statusMatch &&
                searchMatch;

            row.classList.toggle(
                "iv7-market-filter-hidden",
                !show
            );

            if (show) visible++;
        });

        table.classList.toggle(
            "iv7-market-compact", compact
        );

        const count = document.getElementById(
            "iv7MarketCount"
        );

        const label = !body.rows.length ? "Loading IPOs..." : !rows.length ? body.textContent.trim() : visible + " of " +
            rows.length + " IPOs";

        if (count && count.textContent !== label) {
            count.textContent = label;
        }

        if (sortIndex >= 0) {

            const sorted = [...rows].sort((a, b) => {

                const av = a.cells[sortIndex]
                    ?.textContent.trim() || "";

                const bv = b.cells[sortIndex]
                    ?.textContent.trim() || "";

                const an = numeric(av);
                const bn = numeric(bv);

                if (sortIndex !== 0) {

                    if (an === null && bn !== null) return 1;
                    if (bn === null && an !== null) return -1;

                    if (an !== null && bn !== null) {
                        return ascending
                            ? an - bn
                            : bn - an;
                    }
                }

                return ascending
                    ? av.localeCompare(bv)
                    : bv.localeCompare(av);
            });

            if (sorted.some((row, i) => row !== rows[i])) {
                sorted.forEach(row => body.appendChild(row));
            }
        }
    }

    function makeSelect(options, current, callback) {

        const select = make("select");

        options.forEach(([value, label]) => {

            const option = make("option", label);

            option.value = value;

            select.appendChild(option);
        });

        select.value = current;

        select.addEventListener("change", () => {

            callback(select.value);
            applyFilters();
        });

        return select;
    }

    function initialize() {

        const table = findTable();

        if (!table) return;

        if (!document.getElementById("iv7MarketToolbar")) {

            const toolbar = make("div");

            toolbar.id = "iv7MarketToolbar";

            const search = make("input");

            search.type = "search";
            search.placeholder = "Filter IPOs...";
            search.value = query;

            search.setAttribute(
                "aria-label", "Filter market IPOs"
            );

            search.addEventListener("input", () => {

                query = search.value.trim().toLowerCase();
                applyFilters();
            });

            const categorySelect = makeSelect(
                [
                    ["all", "All categories"],
                    ["mainboard", "Mainboard"],
                    ["sme", "SME"]
                ],
                category,
                value => category = value
            );

            const statusSelect = makeSelect(
                [
                    ["all", "All statuses"],
                    ["open", "Open"],
                    ["upcoming", "Upcoming"],
                    ["closed", "Closed"],
                    ["listed", "Listed"]
                ],
                status,
                value => status = value
            );

            const density = make(
                "button",
                compact ? "Comfortable view" : "Compact view"
            );

            density.type = "button";

            density.addEventListener("click", () => {

                compact = !compact;

                density.textContent = compact
                    ? "Comfortable view"
                    : "Compact view";

                applyFilters();
            });

            const reset = make("button", "Reset");

            reset.type = "button";

            reset.addEventListener("click", () => {

                query = "";
                category = "all";
                status = "all";
                sortIndex = -1;

                search.value = "";
                categorySelect.value = "all";
                statusSelect.value = "all";

                applyFilters();
            });

            const count = make("span");

            count.id = "iv7MarketCount";

            toolbar.append(
                search,
                categorySelect,
                statusSelect,
                density,
                reset,
                count
            );

            table.parentNode.insertBefore(
                toolbar, table
            );
        }

        table.querySelectorAll("thead th")
            .forEach((th, index) => {

                if (th.dataset.iv7Sortable) return;

                const label = th.textContent
                    .trim().toLowerCase();

                const sortable = [
                    "name", "gmp", "sub",
                    "price", "ipo size", "lot"
                ].some(x => label === x ||
                    label.startsWith(x + " "));

                if (!sortable) return;

                th.dataset.iv7Sortable = "true";
                th.title = "Click to sort";
                th.tabIndex = 0;

                const sort = () => {

                    ascending = sortIndex === index
                        ? !ascending
                        : index === 0;

                    sortIndex = index;

                    applyFilters();
                };

                th.addEventListener("click", sort);

                th.addEventListener("keydown", event => {

                    if (
                        event.key === "Enter" ||
                        event.key === " "
                    ) {
                        event.preventDefault();
                        sort();
                    }
                });
            });

        applyFilters();
    }

    function schedule() {

        if (scheduled) return;

        scheduled = true;

        requestAnimationFrame(() => {

            scheduled = false;
            initialize();
        });
    }

    function start() {

        new MutationObserver(schedule).observe(
            document.body,
            {
                childList: true,
                subtree: true
            }
        );

        schedule();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }

})();


// V9 EVIDENCE RESEARCH ASSISTANT

(function () {

    function initialize() {

        if (document.getElementById("iv9Assistant")) return;

        const dashboard = document.querySelector(".dashboard");
        if (!dashboard) return;

        const panel = document.createElement("section");
        panel.id = "iv9Assistant";

        panel.innerHTML = `
            <div class="iv9-heading">
                <strong>IPO Research Assistant</strong>
                <span class="iv9-tag">EVIDENCE ENGINE</span>
            </div>
            <div class="iv9-description">
                Explore financial statements, valuation data
                and evidence availability.
            </div>
            <form class="iv9-form">
                <input required maxlength="150"
                    aria-label="Company name"
                    placeholder="Enter IPO company name">
                <button type="submit">Analyze</button>
            </form>
            <div class="iv9-topics">
                <button type="button" class="active"
                    data-topic="financials">Financials</button>
                <button type="button"
                    data-topic="valuation">Valuation</button>
                <button type="button"
                    data-topic="quality">Data quality</button>
                <button type="button"
                    data-topic="sources">Sources</button>
            </div>
            <div class="iv9-output"
                aria-live="polite"></div>
            <div class="iv9-source">
                Source-based analysis. No return forecasts.
            </div>
        `;

        dashboard.prepend(panel);

        const form = panel.querySelector("form");
        const input = panel.querySelector("input");
        const output = panel.querySelector(".iv9-output");
        const submit = form.querySelector("button");

        let topic = "financials";
        let evidence = null;
        let company = "";

        function format(value) {
            if (value === null || value === undefined ||
                value === "") return "Unavailable";

            if (typeof value === "number") {
                return value.toLocaleString("en-IN", {
                    maximumFractionDigits: 2
                });
            }

            return String(value);
        }

        function render() {

            if (!evidence) return;

            const d = evidence;
            const secondary = d.secondary_financial_provider || {};
            const comparison = d.financial_provider_comparison || {};

            const lines = [company, ""];

            if (topic === "financials") {

                const provider = d.available ? d : secondary;

                const rows = Array.isArray(provider.financials)
                    ? provider.financials : [];

                lines.push("Provider: " + format(provider.source));

                if (!rows.length) {
                    lines.push("Financial statements unavailable.");
                }

                rows.slice(0,5).forEach(row => {

                    lines.push("");
                    lines.push(format(row.period || row.year));

                    [
                        ["Revenue","revenue"],
                        ["Total income","total_income"],
                        ["Profit after tax","pat"],
                        ["EBITDA","ebitda"],
                        ["Net worth","net_worth"],
                        ["Borrowings","borrowings"],
                        ["EPS","eps"]
                    ].forEach(([label,key]) => {

                        if (row[key] !== null &&
                            row[key] !== undefined) {
                            lines.push(label + ": " + format(row[key]));
                        }
                    });
                });

                lines.push("");
                lines.push("Units and accounting basis require verification.");
            }

            if (topic === "valuation") {

                const values = d.valuation || {};

                const entries = Object.entries(values).filter(
                    ([key,value]) =>
                        typeof value === "number" ||
                        typeof value === "string"
                );

                if (!entries.length) {
                    lines.push("Valuation data unavailable.");
                }

                entries.slice(0,25).forEach(([key,value]) => {
                    lines.push(
                        key.replace(/_/g," ").toUpperCase()
                        + ": " + format(value)
                    );
                });

                lines.push("");
                lines.push("Reported metrics, not a valuation recommendation.");
            }

            if (topic === "quality") {

                lines.push("Primary financials: " +
                    (d.available ? "Available" : "Unavailable"));

                lines.push("Secondary financials: " +
                    (secondary.available ? "Available" : "Unavailable"));

                const differences = comparison.material_discrepancies;

                lines.push("Material discrepancies: " +
                    format(Array.isArray(differences)
                        ? differences.length : differences));

                lines.push("Independent verification: Not established");
                lines.push("Automatic provider merging: Disabled");
            }

            if (topic === "sources") {

                lines.push("Primary: " + format(d.source));
                lines.push(format(d.source_url));

                lines.push("");
                lines.push("Secondary: " + format(secondary.source));
                lines.push(format(secondary.source_url));

                lines.push("");
                lines.push("Provider agreement does not prove accuracy.");
            }

            output.textContent = lines.join("\n");
        }

        panel.querySelectorAll("[data-topic]").forEach(button => {

            button.addEventListener("click", () => {

                topic = button.dataset.topic;

                panel.querySelectorAll("[data-topic]").forEach(b => {
                    b.classList.toggle("active", b === button);
                });

                render();
            });
        });

        form.addEventListener("submit", async event => {

            event.preventDefault();

            if (submit.disabled) return;

            company = input.value.trim();
            if (!company) return;

            evidence = null;
            submit.disabled = true;
            submit.textContent = "Analyzing...";
            output.textContent = "Retrieving financial evidence...";

            const controller = new AbortController();

            const timeout = setTimeout(
                () => controller.abort(), 90000
            );

            try {

                const response = await fetch(
                    "/api/ipo/" + encodeURIComponent(company)
                    + "/financials",
                    {signal: controller.signal}
                );

                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }

                evidence = await response.json();
                render();

            } catch (error) {

                output.textContent =
                    "Research unavailable: " + error.message;

            } finally {

                clearTimeout(timeout);
                submit.disabled = false;
                submit.textContent = "Analyze";
            }
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialize);
    } else {
        initialize();
    }

})();





// V15 COMPACT MARKET DATES

(function () {

    const pattern = /(\d{1,2})[-\s]+([A-Za-z]{3})\s*(?:\u2192|\u2013|->|to)\s*(\d{1,2})[-\s]+([A-Za-z]{3})/gi;

    let pending = false;

    function update() {

        pending = false;

        document.querySelectorAll(
            "#currentGmpTableView td, #currentGmpGrid"
        ).forEach(root => {

            const walker = document.createTreeWalker(
                root, NodeFilter.SHOW_TEXT
            );

            let node;

            while ((node = walker.nextNode())) {

                const value = node.nodeValue;

                const next = value.replace(
                    pattern,
                    (_,d1,m1,d2,m2) =>
                        m1.toLowerCase() === m2.toLowerCase()
                        ? d1 + "\u2013" + d2 + " " + m2
                        : d1 + " " + m1 + "\u2013" + d2 + " " + m2
                );

                if (value !== next) {
                    node.nodeValue = next;
                }
            }

            root.querySelectorAll("div,span,small,a").forEach(el => {

                if (el.children.length === 0 &&
                    el.textContent.trim() === "Business information") {
                    el.hidden = true;
                    el.style.display = "none";
                }
            });
        });
    }

    function schedule() {
        if (pending) return;
        pending = true;
        requestAnimationFrame(update);
    }

    function init() {

        new MutationObserver(schedule).observe(
            document.body,
            {
                childList: true,
                characterData: true,
                subtree: true
            }
        );

        schedule();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded",init);
    } else {
        init();
    }

})();



// V16 IST TIMESTAMPS

function currentGmpISTTimestamp(value) {

    if (!value) return "\u2014";

    let raw = String(value).trim().replace(" ", "T");

    if (!/(Z|[+-]\d{2}:?\d{2})$/i.test(raw)) {
        raw += "Z";
    }

    const date = new Date(raw);

    if (Number.isNaN(date.getTime())) {
        return "\u2014";
    }

    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).formatToParts(date);

    const get = type =>
        parts.find(p => p.type === type)?.value || "";

    return get("day") + " " + get("month") +
        ", " + get("hour") + ":" + get("minute");
}



// V29 INTERACTIVE MARKET OVERVIEW

(function () {

    const filters = {
        "OPEN": "open",
        "UPCOMING": "upcoming",
        "CLOSING SOON": "closing_soon",
        "CLOSED": "closed"
    };

    function getStatusSelect() {

        return Array.from(
            document.querySelectorAll(
                "#iv7MarketToolbar select"
            )
        ).find(select =>
            Array.from(select.options).some(
                option => option.value === "open"
            )
        );
    }

    function updateCards() {

        const select = getStatusSelect();

        if (!select) return;

        if (!Array.from(select.options).some(
            option => option.value === "closing_soon"
        )) {

            select.add(
                new Option(
                    "Closing soon",
                    "closing_soon"
                )
            );
        }

        document.querySelectorAll(
            ".dashboard .stats > *"
        ).forEach(card => {

            const text = card.textContent
                .replace(/\\s+/g, " ")
                .trim()
                .toUpperCase();

            const label = Object.keys(filters)
                .find(key => text.startsWith(key));

            if (!label) return;

            const status = filters[label];

            card.classList.add("iv29-market-stat");

            card.classList.toggle(
                "iv29-stat-active",
                select.value === status
            );

            card.setAttribute("role", "button");
            card.setAttribute("tabindex", "0");

            card.setAttribute(
                "aria-pressed",
                String(select.value === status)
            );

            if (card.dataset.iv29Bound) return;

            card.dataset.iv29Bound = "1";

            function activate() {

                const control = getStatusSelect();

                if (!control) return;

                control.value =
                    control.value === status
                    ? "all" : status;

                control.dispatchEvent(
                    new Event("change", {
                        bubbles: true
                    })
                );

                updateCards();
            }

            card.addEventListener("click", activate);

            card.addEventListener("keydown", event => {

                if (event.key === "Enter" ||
                    event.key === " ") {

                    event.preventDefault();
                    activate();
                }
            });
        });
    }

    let pending = false;

    function schedule() {

        if (pending) return;

        pending = true;

        requestAnimationFrame(() => {
            pending = false;
            updateCards();
        });
    }

    function start() {

        updateCards();

        document.addEventListener(
            "change", schedule
        );

        document.addEventListener(
            "click", schedule
        );

        new MutationObserver(schedule).observe(
            document.body,
            {
                childList: true,
                subtree: true
            }
        );
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded", start
        );
    } else {
        start();
    }

})();

function quote76(i){

    const v=i.gmp_value
    const p=i.price

    const missing=[
        '\u2014',
        '',
        'No recorded GMP'
    ]

    if(
        !Number.isFinite(v) ||
        !Number.isFinite(p) ||
        p<=0
    )return missing

    const when=String(
        i.gmp_as_of ||
        i.fetched_at ||
        'Undated'
    ).replace(/[^a-zA-Z0-9 :.-]/g,'')

    const amount=
        (v<0?'-':'')+
        '\u20b9'+
        Math.abs(v).toLocaleString(
            'en-IN',
            {maximumFractionDigits:2}
        )

    return [
        amount,
        '('+(100*v/p).toFixed(2)+'%)',
        'Unofficial GMP | '+when
    ]
}

async function sync77(){

    try{

        const res=await fetch(
            '/quotes77.json',
            {cache:'no-store'}
        )

        if(!res.ok)throw Error(res.status)

        window.feed77=await res.json()

        if(currentGmpSourceItems.length){
            renderRecent(currentGmpSourceItems)
        }

    }catch(e){

        console.warn('Quote refresh failed',e)

    }
}

sync77()

setInterval(sync77,60000)
