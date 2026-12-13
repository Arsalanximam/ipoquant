

const input = document.getElementById("companyInput");
const btn = document.getElementById("goBtn");
const searchSuggestions = document.getElementById("searchSuggestions");

let trackedIPOs = [];
let searchIPOs = [];
let suggestionItems = [];
let activeSuggestion = -1;
const statusBox = document.getElementById("statusBox");
const errorBox = document.getElementById("errorBox");
const resultBox = document.getElementById("resultBox");

const trackedCount = document.getElementById("trackedCount");
const openCount = document.getElementById("openCount");
const upcomingCount = document.getElementById("upcomingCount");
const closingCount = document.getElementById("closingCount");
const allottedCount = document.getElementById("AllottedCount");
const closedCount = document.getElementById("closedCount");
const gmpCount = document.getElementById("gmpCount");
const averageGmp = document.getElementById("averageGmp");

const leadersBox = document.getElementById("leadersBox");
const losersBox = document.getElementById("losersBox");
const recentTable = document.getElementById("recentTable");
const currentGmpGrid = document.getElementById("currentGmpGrid");
const currentGmpTableView = document.getElementById("currentGmpTableView");
const gridViewBtn = document.getElementById("gridViewBtn");
const tableViewBtn = document.getElementById("tableViewBtn");


function escapeHTML(value){

  if(value === null || value === undefined){
    return "";
  }

  return String(value)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}


function plain(value){

  if(value === null || value === undefined || value === ""){
    return "—";
  }

  return escapeHTML(value);
}


function money(value){

  if(value === null || value === undefined){
    return "—";
  }

  return "₹" + Number(value).toLocaleString("en-IN");
}


function starsHTML(value){

  const full = Math.round(Number(value) || 0);

  let html = "";

  for(let i = 1; i <= 5; i++){

    html += `
      <span class="${i <= full ? "star-on" : "star-off"}">★</span>
    `;

  }

  return html;
}


function formatDate(value){

  if(!value){
    return "—";
  }

  try{

    return new Date(value).toLocaleString("en-IN",{
      day:"2-digit",
      month:"short",
      hour:"2-digit",
      minute:"2-digit"
    });

  }catch{

    return value;

  }
}


function formatIPODate(value){

  if(!value){
    return "—";
  }

  try{

    const parsed = new Date(value);

    if(Number.isNaN(parsed.getTime())){
      return escapeHTML(value);
    }

    return parsed.toLocaleDateString("en-IN",{
      day:"2-digit",
      month:"short",
      year:"numeric"
    });

  }catch{

    return escapeHTML(value);

  }
}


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
            ${escapeHTML(item.company)}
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
                   ${item.gmp_pct}%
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
  return String(value || '—')
    .replace(/\s+(?:BSE|NSE)\s+(?:SMEC|SMEO|SME)\s*$/i,'')
    .replace(/\s+IPOC\s*$/i,'')
    .replace(/\s+IPO\s*$/i,'')
    .trim();
}

function currentGmpCompanyKey(value){
  return currentGmpDisplayName(value)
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

function renderRecent(items){
  currentGmpSourceItems = Array.isArray(items) ? items : [];
  let validItems = dedupeCurrentGmpItems(items).filter(item => {
    // Once the IPO is listed, it belongs in the analysis/history sections
    // below and should automatically disappear from Current IPO GMP.
    if(getCurrentIPOStatus(item) === "listed") return false;

    // Keep a closed IPO visible for only 2 calendar days after its
    // closing date. This is a CURRENT-TABLE display rule only; historical
    // snapshots and weekly analytics remain untouched.
    const closeDate = parseIPODate(item.close_date, false);

    if(closeDate){
      const today = new Date();
      today.setHours(0,0,0,0);
      closeDate.setHours(0,0,0,0);

      const daysSinceClose = Math.floor(
        (today.getTime() - closeDate.getTime()) / 86400000
      );

      if(daysSinceClose > 2) return false;
    }

    const price = Number(item.price);
    const hasPrice = Number.isFinite(price) && price > 0;
    const hasDate = [item.open_date,item.close_date,item.allotment_date,item.listing_date]
      .some(value => String(value || '').trim());
    const hasSize = Boolean(String(item.ipo_size || '').trim());
    const hasLot = Boolean(String(item.lot_size || '').trim());
    // Include announced/upcoming IPOs even when the price is still TBD.
    return Boolean(String(item.company || '').trim()) && hasDate && (hasSize || hasLot || hasPrice);
  });

  // Upcoming IPOs have not opened yet, so subscription must never be shown
  // from stale/historical snapshots.
  validItems = validItems.map(item => {
    if(getCurrentIPOStatus(item) === "upcoming"){
      return {
        ...item,
        sub_overall: null,
        sub_qib: null,
        sub_nii: null,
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
  validItems.sort((a,b) => {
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

  if(!validItems.length){
    recentTable.innerHTML='<tr><td colspan="12" class="empty">No current IPO data available.</td></tr>';
    currentGmpGrid.innerHTML='<div class="empty">No current IPO data available.</div>';
    return;
  }

  const rowData = validItems.map(item => {
    const gmpValue=Number(item.gmp_value);
    const hasGmp=Number.isFinite(gmpValue);
    const gmpClass=hasGmp&&gmpValue<0?'gmp-negative':'gmp-positive';
    const flames=Number(item.gmp_rating_flames);
    const rating=Number.isFinite(flames)&&flames>0
      ? '🔥'.repeat(Math.min(flames,5))
      : item.star_rating ? `${item.star_rating} ★` : '—';
    const price=Number(item.price);
    const priceText=Number.isFinite(price)
      ? new Intl.NumberFormat('en-IN',{maximumFractionDigits:2}).format(price) : 'TBD';
    const subscription=item.sub_overall!==null&&item.sub_overall!==undefined&&String(item.sub_overall).trim()!==''
      ? `${item.sub_overall}x` : '—';
    const company=escapeHTML(currentGmpDisplayName(item.company||'—'));
    const categoryLabel=currentGmpCategory(item);
    const businessLabel=currentGmpBusiness(item);
    const marketClass=categoryLabel === 'SME' ? 'market-sme' : 'market-mainboard';
    const statusClass=currentGmpStatusClass(getCurrentIPOStatus(item));
    const gmpText=hasGmp ? `₹${gmpValue}` : '₹--';
    const pctText=item.gmp_pct!==null&&item.gmp_pct!==undefined&&String(item.gmp_pct).trim()!=='' ? `(${item.gmp_pct}%)` : '';
    const openText=formatCurrentGMPDate(item.open_date);
    const closeText=formatCurrentGMPDate(item.close_date);
    const period=`${openText} <span class="date-arrow">→</span> ${closeText}`;
    const boa=formatCurrentGMPDate(item.allotment_date);
    const listing=formatCurrentGMPDate(item.listing_date);
    const updated=formatCurrentGMPUpdated(item.fetched_at);
    const anchor=item.anchor===true ? '<span class="anchor-yes" title="Anchor participation">✓</span>' : '—';
    const statusLabel=String(getCurrentIPOStatus(item)||'').replaceAll('_',' ');
    return {item,gmpValue,hasGmp,gmpClass,rating,priceText,subscription,company,categoryLabel,businessLabel,marketClass,statusClass,gmpText,pctText,openText,closeText,period,boa,listing,updated,anchor,statusLabel};
  });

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
        <td class="gmp-cell ${d.gmpClass}">${d.gmpText} ${d.pctText ? `<span class="gmp-pct">${d.pctText}</span>` : ''}</td>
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
        <div class="current-gmp-metric"><span class="current-gmp-label">GMP</span><div class="current-gmp-value ${d.gmpClass}">${d.gmpText} ${d.pctText ? `<span class="current-gmp-subtle">${d.pctText}</span>` : ''}</div></div>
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


function parseIPODate(value, endOfDay = false){

  if(value === null || value === undefined){
    return null;
  }

  const text = String(value).trim();

  if(!text){
    return null;
  }

  // ISO format: YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss
  let match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);

  if(match){

    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);

    const date = new Date(year, month, day);

    if(Number.isNaN(date.getTime())){
      return null;
    }

    if(endOfDay){
      date.setHours(23,59,59,999);
    }

    return date;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  match = text.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);

  if(match){

    const day = Number(match[1]);
    const month = Number(match[2]) - 1;
    const year = Number(match[3]);

    const date = new Date(year, month, day);

    if(Number.isNaN(date.getTime())){
      return null;
    }

    if(endOfDay){
      date.setHours(23,59,59,999);
    }

    return date;
  }

  // DD Mon YYYY / DD Mon, YYYY / DD Month YYYY
  match = text.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})/);

  if(match){

    const day = Number(match[1]);
    const monthText = match[2].toLowerCase();
    const year = Number(match[3]);

    const months = {
      jan:0,
      january:0,
      feb:1,
      february:1,
      mar:2,
      march:2,
      apr:3,
      april:3,
      may:4,
      jun:5,
      june:5,
      jul:6,
      july:6,
      aug:7,
      august:7,
      sep:8,
      sept:8,
      september:8,
      oct:9,
      october:9,
      nov:10,
      november:10,
      dec:11,
      december:11
    };

    if(Object.prototype.hasOwnProperty.call(months,monthText)){

      const date = new Date(
        year,
        months[monthText],
        day
      );

      if(Number.isNaN(date.getTime())){
        return null;
      }

      if(endOfDay){
        date.setHours(23,59,59,999);
      }

      return date;
    }
  }

  // DD Mon / DD-MMM without a year.
  // The IPO API commonly returns dates like "8-Sep" or "16-Sep".
  match = text.match(/^(\d{1,2})[\s-]+([A-Za-z]+)$/);

  if(match){

    const day = Number(match[1]);
    const monthText = match[2].toLowerCase();

    const months = {
      jan:0,
      january:0,
      feb:1,
      february:1,
      mar:2,
      march:2,
      apr:3,
      april:3,
      may:4,
      jun:5,
      june:5,
      jul:6,
      july:6,
      aug:7,
      august:7,
      sep:8,
      sept:8,
      september:8,
      oct:9,
      october:9,
      nov:10,
      november:10,
      dec:11,
      december:11
    };

    if(Object.prototype.hasOwnProperty.call(months, monthText)){

      const now = new Date();
      const date = new Date(
        now.getFullYear(),
        months[monthText],
        day
      );

      if(Number.isNaN(date.getTime())){
        return null;
      }

      if(endOfDay){
        date.setHours(23,59,59,999);
      }

      return date;
    }
  }

  // Last-resort browser parsing.
  const fallback = new Date(text);

  if(Number.isNaN(fallback.getTime())){
    return null;
  }

  if(endOfDay){
    fallback.setHours(23,59,59,999);
  }

  return fallback;
}


/* =========================================================
   IPO STATUS V3
   One date-based status source for the dashboard + analysis.
   Closing Soon = currently open AND closing today/tomorrow.
   Listed takes priority over Closed.
   ========================================================= */
function formatIPOStatus(status){
  const labels = {
    upcoming: 'Upcoming',
    open: 'Open',
    closing_soon: 'Closing Soon',
    closed: 'Closed',
    listed: 'Listed',
    allotted: 'Allotted',
    unknown: 'Unknown'
  };
  return labels[String(status || '').trim().toLowerCase()] || 'Unknown';
}

function getCurrentIPOStatus(item){

  if(!item){
    return "unknown";
  }

  const today = new Date();
  today.setHours(0,0,0,0);

  const openDate = parseIPODate(item.open_date, false);
  const closeDate = parseIPODate(item.close_date, true);
  const listingDate = parseIPODate(item.listing_date, false);

  if(listingDate){
    listingDate.setHours(0,0,0,0);
    if(today >= listingDate){
      return "listed";
    }
  }

  if(closeDate){
    const closeDay = new Date(closeDate);
    closeDay.setHours(0,0,0,0);

    if(today > closeDay){
      return "closed";
    }

    if(openDate){
      const openDay = new Date(openDate);
      openDay.setHours(0,0,0,0);

      if(today < openDay){
        return "upcoming";
      }

      if(today >= openDay && today <= closeDay){
        const daysToClose =
          Math.round((closeDay.getTime() - today.getTime()) / 86400000);

        if(daysToClose >= 0 && daysToClose <= 1){
          return "closing_soon";
        }

        return "open";
      }
    }
  }

  if(openDate){
    openDate.setHours(0,0,0,0);

    if(today < openDate){
      return "upcoming";
    }

    // We know the IPO has opened, but if the close date is unavailable,
    // do not trust a stale backend "listed" status.
    if(!closeDate){
      return "open";
    }
  }

  // Only fall back to the backend status when no lifecycle date is usable.
  // This avoids incorrectly showing every IPO as "listed".
  if(!openDate && !closeDate && !listingDate){
    return String(item.status || "unknown").trim().toLowerCase() || "unknown";
  }

  return "unknown";
}


function statusDisplay(status){
  return formatIPOStatus(status);
}


function isClosingSoonStatus(status){
  return String(status || "").trim().toLowerCase() === "closing_soon";
}


function closeSuggestions(){
  searchSuggestions.classList.remove("show");
  searchSuggestions.innerHTML = "";
  suggestionItems = [];
  activeSuggestion = -1;
}

function getLocalSearchMatches(query){
  const q = String(query || "").trim().toLowerCase();

  if(!q){
    return [];
  }

  const source = [
    ...searchIPOs,
    ...trackedIPOs,
  ];

  const seen = new Set();

  return source
    .filter(item => {
      const company = String(item.company || "").trim();
      if(!company) return false;

      const key = company.toLowerCase();
      if(seen.has(key)) return false;

      seen.add(key);
      return key.includes(q);
    })
    .sort((a,b) => {
      const an = String(a.company || "").toLowerCase();
      const bn = String(b.company || "").toLowerCase();
      const aStarts = an.startsWith(q) ? 0 : 1;
      const bStarts = bn.startsWith(q) ? 0 : 1;
      return aStarts - bStarts || an.localeCompare(bn);
    })
    .slice(0, 20);
}

function renderSuggestions(matches){
  suggestionItems = matches;
  activeSuggestion = -1;

  if(!matches.length){
    searchSuggestions.innerHTML = `
      <div class="search-empty">
        No IPO found for this search.
      </div>
    `;
    searchSuggestions.classList.add("show");
    return;
  }

  searchSuggestions.innerHTML = matches.map((item,index) => {
    const status = formatIPOStatus(getCurrentIPOStatus(item));
    const price = item.price !== null && item.price !== undefined
      ? `₹${item.price}`
      : "";

    return `
      <button
        type="button"
        class="search-suggestion"
        data-index="${index}"
        role="option"
        aria-label="${escapeHTML(item.company)} ${status}${price ? `, ${price}` : ""}"
      >
        <span class="search-suggestion-name">${escapeHTML(item.company)}</span>
        <span class="search-suggestion-meta">${status}${price ? ` · ${price}` : ""}</span>
      </button>
    `;
  }).join("");

  searchSuggestions.classList.add("show");

  searchSuggestions.querySelectorAll(".search-suggestion").forEach(button => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.index);
      const item = suggestionItems[index];
      if(!item) return;

      input.value = item.company;
      closeSuggestions();
      rateIPO();
    });
  });
}

let searchRequestId = 0;

async function updateSuggestions(query){
  const q = String(query || "").trim();
  const requestId = ++searchRequestId;

  if(!q){
    closeSuggestions();
    return;
  }

  // Show local results immediately while the full database search loads.
  renderSuggestions(getLocalSearchMatches(q));

  try{
    const response = await fetch(
      `/api/search?q=${encodeURIComponent(q)}`
    );

    if(!response.ok){
      return;
    }

    const data = await response.json();

    // Ignore an older response if the user has already typed more.
    if(requestId !== searchRequestId){
      return;
    }

    const matches = Array.isArray(data.ipos)
      ? data.ipos
      : [];

    renderSuggestions(matches);

  }catch(error){
    console.warn("IPO search unavailable:", error);
  }
}


function updateSuggestionActive(){
  const buttons = searchSuggestions.querySelectorAll(".search-suggestion");
  buttons.forEach((button,index) => {
    button.classList.toggle("active", index === activeSuggestion);
  });
}

function renderWeeklyGMPList(targetId, items, mode){
  const target = document.getElementById(targetId);
  if(!target) return;

  if(!Array.isArray(items) || !items.length){
    const emptyMessage = mode === "mover"
      ? "No directional GMP movement recorded this week. The available weekly snapshots are unchanged."
      : "No weekly GMP data available.";
    target.innerHTML = `<div class="weekly-empty">${emptyMessage}</div>`;
    return;
  }

  target.innerHTML = items.map((item,index) => {
    const company = escapeHTML(item.company || "Unknown IPO");
    const value = item.gmp_value === null || item.gmp_value === undefined
      ? "—"
      : money(item.gmp_value);
    const change = Number(item.change);
    const changeText = Number.isFinite(change)
      ? `${change > 0 ? "+" : ""}${money(change)}`
      : "—";
    const changeClass = change > 0
      ? "weekly-change-up"
      : change < 0
        ? "weekly-change-down"
        : "weekly-meta";
    const changeLabel = mode === "leader"
      ? `${formatIPOStatus(getCurrentIPOStatus(item))} · ${item.snapshot_count || 0} snapshots`
      : mode === "mover"
        ? `Week change · ${changeText}`
        : `${formatIPOStatus(getCurrentIPOStatus(item))} · Week change ${changeText}`;

    return `
      <div class="weekly-row">
        <div class="weekly-rank">${index + 1}</div>
        <div>
          <div class="weekly-name">${company}</div>
          <div class="weekly-meta">${escapeHTML(changeLabel)}</div>
        </div>
        <div>
          <div class="weekly-value">${value}</div>
          ${mode === "mover" ? `<div class="${changeClass}">${changeText}</div>` : ""}
        </div>
      </div>
    `;
  }).join("");
}


function renderWeeklySubscriptionList(targetId, items, mode){
  const target = document.getElementById(targetId);
  if(!target) return;
  if(!Array.isArray(items) || !items.length){
    target.innerHTML = `<div class="subscription-intel-empty">No directional subscription movement recorded this week. The available snapshots do not show a usable first-to-latest change.</div>`;
    return;
  }
  target.innerHTML = items.map((item,index) => {
    const company = escapeHTML(item.company || "Unknown IPO");
    const sub = Number(item.subscription);
    const change = item.subscription_change === null || item.subscription_change === undefined ? null : Number(item.subscription_change);
    const value = Number.isFinite(sub) ? `${sub}x` : "—";
    const changeText = Number.isFinite(change) ? `${change > 0 ? "+" : ""}${change}x` : "—";
    let meta = `${formatIPOStatus(getCurrentIPOStatus(item))}`;
    if(mode === "leader" || mode === "loser") meta += ` · ${Number.isFinite(change) ? `Week change ${changeText}` : "No earlier snapshot"}`;
    else meta += ` · Week change ${changeText}`;
    return `<div class="weekly-row"><div class="weekly-rank">${index+1}</div><div><div class="weekly-name">${company}</div><div class="weekly-meta">${meta}</div></div><div><div class="weekly-value">${value}</div>${mode === "rise" ? `<div class="weekly-change-up">${changeText}</div>` : mode === "fall" ? `<div class="weekly-change-down">${changeText}</div>` : ""}</div></div>`;
  }).join("");
}

async function loadWeeklyGMP(){
  const section = document.getElementById("weeklyGmpSection");
  try{
    const response = await fetch("/api/gmp-weekly");
    if(!response.ok){
      throw new Error(`Weekly GMP returned ${response.status}`);
    }

    const data = await response.json();
    const period = data.period || {};

    const periodEl = document.getElementById("weeklyPeriod");
    const averageEl = document.getElementById("weeklyAverage");
    const medianEl = document.getElementById("weeklyMedian");
    const highEl = document.getElementById("weeklyHigh");
    const lowEl = document.getElementById("weeklyLow");
    const highNoteEl = document.getElementById("weeklyHighNote");
    const lowNoteEl = document.getElementById("weeklyLowNote");
    const highCompanyEl = document.getElementById("weeklyHighCompany");
    const lowCompanyEl = document.getElementById("weeklyLowCompany");
    const highObservedEl = document.getElementById("weeklyHighObserved");
    const lowObservedEl = document.getElementById("weeklyLowObserved");

    if(periodEl) periodEl.textContent = period.label || "This week";
    if(averageEl) averageEl.textContent = money(data.average_gmp);

    const risingEl = document.getElementById("weeklyRising");
    const fallingEl = document.getElementById("weeklyFalling");
    const unchangedEl = document.getElementById("weeklyUnchanged");
    const snapshotsEl = document.getElementById("weeklySnapshots");
    if(risingEl) risingEl.textContent = Number(data.rising_count || 0);
    if(fallingEl) fallingEl.textContent = Number(data.falling_count || 0);
    if(unchangedEl) unchangedEl.textContent = Number(data.unchanged_count || 0);
    if(snapshotsEl) snapshotsEl.textContent = Number(data.snapshot_count || 0);
    if(medianEl) medianEl.textContent = money(data.median_gmp);

    const subscriptionAverageEl = document.getElementById("subscriptionAverage");
    const subscriptionMedianEl = document.getElementById("subscriptionMedian");
    const subscriptionAbove1El = document.getElementById("subscriptionAbove1");
    const subscriptionDemandReadEl = document.getElementById("subscriptionDemandRead");
    const subscriptionDemandNoteEl = document.getElementById("subscriptionDemandNote");
    if(subscriptionAverageEl) subscriptionAverageEl.textContent = Number.isFinite(Number(data.subscription_average)) ? `${Number(data.subscription_average)}x` : "—";
    if(subscriptionMedianEl) subscriptionMedianEl.textContent = Number.isFinite(Number(data.subscription_median)) ? `${Number(data.subscription_median)}x` : "—";
    if(subscriptionAbove1El) subscriptionAbove1El.textContent = `${Number(data.subscription_above_1_count || 0)} / ${Number(data.subscription_available_count || 0)}`;
    if(subscriptionDemandReadEl) subscriptionDemandReadEl.textContent = data.subscription_demand_read || "—";
    if(subscriptionDemandNoteEl){
      const strong = Number(data.subscription_above_10_count || 0);
      const weak = Number(data.subscription_below_1_count || 0);
      subscriptionDemandNoteEl.textContent = `${strong} at ≥10x · ${weak} below 1x`;
    }

    const high = data.highest_observed;
    const low = data.lowest_observed;

    if(highEl) highEl.textContent = money(high?.gmp_value);
    if(lowEl) lowEl.textContent = money(low?.gmp_value);
    if(highNoteEl) highNoteEl.textContent = high?.company ? escapeHTML(high.company) : "No data";
    if(lowNoteEl) lowNoteEl.textContent = low?.company ? escapeHTML(low.company) : "No data";
    if(highCompanyEl) highCompanyEl.textContent = high?.company ? escapeHTML(high.company) : "No data";
    if(lowCompanyEl) lowCompanyEl.textContent = low?.company ? escapeHTML(low.company) : "No data";
    if(highObservedEl) highObservedEl.textContent = money(high?.gmp_value);
    if(lowObservedEl) lowObservedEl.textContent = money(low?.gmp_value);

    renderWeeklyGMPList("weeklyLeaders", data.leaders, "leader");
    renderWeeklyGMPList("weeklyLosers", data.losers, "loser");
    renderWeeklyGMPList("weeklyMoversUp", data.movers_up, "mover");
    renderWeeklyGMPList("weeklyMoversDown", data.movers_down, "mover");

    const subAvailable = document.getElementById("subscriptionAvailable");
    if(subAvailable) subAvailable.textContent = `${Number(data.subscription_available_count || 0)} IPOs with subscription data`;
    renderWeeklySubscriptionList("subscriptionLeaders", data.subscription_leaders, "leader");
    renderWeeklySubscriptionList("subscriptionLosers", data.subscription_losers, "loser");
    renderWeeklySubscriptionList("subscriptionRisers", data.subscription_risers, "rise");
    renderWeeklySubscriptionList("subscriptionFalls", data.subscription_falls, "fall");

  }catch(error){
    console.warn("Weekly GMP intelligence unavailable:", error);
    if(section){
      const ids = ["weeklyLeaders","weeklyLosers","weeklyMoversUp","weeklyMoversDown"];
      ids.forEach(id => {
        const el = document.getElementById(id);
        if(el) el.innerHTML = `<div class="weekly-empty">Weekly GMP data unavailable.</div>`;
      });
      const periodEl = document.getElementById("weeklyPeriod");
      if(periodEl) periodEl.textContent = "Unavailable";
    }
  }
}


function formatFreshnessAge(seconds){

  const totalMinutes = Math.max(0, Math.floor(Number(seconds || 0) / 60));

  if(totalMinutes < 60){
    return `${totalMinutes}m`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return minutes
    ? `${hours}h ${minutes}m`
    : `${hours}h`;
}


function formatFetchedTime(value){

  if(!value){
    return "—";
  }

  const date = new Date(value);

  if(Number.isNaN(date.getTime())){
    return String(value);
  }

  return date.toLocaleString("en-IN",{
    day:"2-digit",
    month:"short",
    hour:"numeric",
    minute:"2-digit"
  });
}


function updateCacheFreshness(cache){

  const el = document.getElementById("cacheFreshness");

  if(!el){
    return;
  }

  if(!cache || !cache.latest_fetched_at){
    el.className = "cache-freshness stale";
    el.innerHTML = `
      <span class="cache-freshness-dot"></span>
      <span>Data freshness unavailable</span>
    `;
    return;
  }

  const age = formatFreshnessAge(cache.age_seconds);
  const fetched = formatFetchedTime(cache.latest_fetched_at);
  const stale = Boolean(cache.is_stale);

  el.className = `cache-freshness ${stale ? "stale" : "fresh"}`;
  el.innerHTML = `
    <span class="cache-freshness-dot"></span>
    <span>${stale ? "Data is stale" : "Data is fresh"}: ${age} ago · last fetched ${escapeHTML(fetched)}</span>
  `;
}


async function loadDashboard(){

  try{

    const response =
      await fetch("/api/dashboard");

    if(!response.ok){

      throw new Error(
        `Dashboard returned ${response.status}`
      );

    }

    const data =
      await response.json();

    // Read freshness metadata only; this never triggers a scrape.
    try{
      const cacheResponse = await fetch("/api/cache-status");
      if(cacheResponse.ok){
        updateCacheFreshness(await cacheResponse.json());
      }else{
        updateCacheFreshness(null);
      }
    }catch(cacheError){
      console.warn("Cache freshness unavailable:", cacheError);
      updateCacheFreshness(null);
    }

    let items =
      Array.isArray(data.ipos)
        ? data.ipos
        : [];

    // Always derive the visible status from the IPO dates.
    // This prevents an old snapshot status from making the dashboard
    // disagree with the actual calendar.
    items = items.map(item => ({
      ...item,
      status: getCurrentIPOStatus(item)
    }));

    trackedIPOs = items.filter(item =>
      item && String(item.company || "").trim()
    );

    // Keep a separate search source so autocomplete can show every
    // tracked IPO, including closed/listed ones, without changing the
    // dashboard statistics or cards.
    searchIPOs = [...trackedIPOs];

    // Also ask the IPO endpoint for the latest tracked list. If it is
    // available, merge it with the dashboard list so autocomplete does
    // not accidentally miss an IPO while the dashboard is refreshing.
    try {
      const ipoResponse = await fetch("/api/ipos");
      if(ipoResponse.ok){
        const ipoData = await ipoResponse.json();
        if(Array.isArray(ipoData)){
          searchIPOs = [...searchIPOs, ...ipoData];
        } else if(Array.isArray(ipoData.ipos)){
          searchIPOs = [...searchIPOs, ...ipoData.ipos];
        }
      }
    }catch(searchError){
      console.warn("Autocomplete source unavailable:", searchError);
    }

    // ---------------------------------------------------
    // STATUS COUNTS
    // ---------------------------------------------------

    const statusCounts = {
      open: 0,
      upcoming: 0,
      listed: 0,
      closed: 0,
      allotted: 0,
      unknown: 0
    };

    items.forEach(item => {

      const status = getCurrentIPOStatus(item);

      // Closing Soon is a display/urgency state, not a separate
      // lifecycle state. Count it under Open as well.
      if(status === "closing_soon"){
        statusCounts.open++;
        return;
      }

      if(
        Object.prototype.hasOwnProperty.call(
          statusCounts,
          status
        )
      ){

        statusCounts[status]++;

      }else{

        statusCounts.unknown++;

      }

    });


    // ---------------------------------------------------
    // GMP DATA
    // ---------------------------------------------------

    const gmpItems =
      items.filter(item =>
        item.gmp_value !== null &&
        item.gmp_value !== undefined &&
        Number.isFinite(
          Number(item.gmp_value)
        )
      );

    const avgGmp =
      gmpItems.length
        ? gmpItems.reduce(
            (sum,item) =>
              sum + Number(item.gmp_value),
            0
          ) / gmpItems.length
        : null;


    // ---------------------------------------------------
    // TOP STATISTICS
    // ---------------------------------------------------

    // Keep this overview focused only on the four useful market states.
    // Closing Soon is a subset of currently open IPOs, so it is counted
    // separately for visibility while Open IPOs remain the broader count.
    openCount.textContent =
      statusCounts.open;

    upcomingCount.textContent =
      statusCounts.upcoming;

    const closingSoonItems = items.filter(item =>
      isClosingSoonStatus(getCurrentIPOStatus(item))
    );

    closingCount.textContent =
      closingSoonItems.length;

    closedCount.textContent =
      statusCounts.closed;


    // ---------------------------------------------------
    // GMP LEADERS
    // ---------------------------------------------------

    // ---------------------------------------------------
    // GMP LEADERS / LOWEST GMP
    // CURRENT IPOs ONLY
    // ---------------------------------------------------

    // These cards must follow the same current-IPO visibility rule
    // as the main Current IPO GMP table. Do not show old listed IPOs
    // or IPOs that closed more than 2 calendar days ago.
    const currentGmpItems =
      dedupeCurrentGmpItems(gmpItems)
        .filter(item => {

          if(getCurrentIPOStatus(item) === "listed") return false;

          const closeDate = parseIPODate(
            item.close_date,
            false
          );

          if(closeDate){

            const today = new Date();
            today.setHours(0,0,0,0);
            closeDate.setHours(0,0,0,0);

            const daysSinceClose = Math.floor(
              (today.getTime() - closeDate.getTime()) /
              86400000
            );

            if(daysSinceClose > 2) return false;
          }

          return true;
        });

    const leaders =
      [...currentGmpItems]
        .sort(
          (a,b) =>
            Number(b.gmp_value) -
            Number(a.gmp_value)
        )
        .slice(0,5);


    // ---------------------------------------------------
    // LOWEST GMP
    // ---------------------------------------------------

    const losers =
      [...currentGmpItems]
        .sort(
          (a,b) =>
            Number(a.gmp_value) -
            Number(b.gmp_value)
        )
        .slice(0,5);


    renderIPOList(
      leaders,
      leadersBox
    );

    renderIPOList(
      losers,
      losersBox
    );


    // ---------------------------------------------------
    // RECENT ACTIVITY
    // ---------------------------------------------------

    // Current IPO GMP should show all currently announced/upcoming/open IPOs,
    // while automatically removing IPOs once their listing date has arrived.
    // The IPO endpoint can contain newly announced issues that are not yet
    // present in the dashboard snapshot, so merge both sources here.
    const currentGmpSource = [
      ...items,
      ...searchIPOs
    ];

    renderRecent(
      currentGmpSource
    );

    // Load market-level GMP intelligence independently so a weekly
    // analytics failure never blocks the main dashboard.
    loadWeeklyGMP();


  }catch(error){

    console.error(
      "Dashboard error:",
      error
    );

    leadersBox.innerHTML =
      `<div class="empty">
        Dashboard data unavailable.
       </div>`;

    losersBox.innerHTML =
      `<div class="empty">
        Dashboard data unavailable.
       </div>`;

    recentTable.innerHTML =
      `<tr>
        <td colspan="6" class="empty">
          Dashboard data unavailable.
        </td>
      </tr>`;

  }

}

function renderHistoryCharts(history){

  const chart = document.getElementById("historyChart");
  const badge = document.getElementById("historyTrendBadge");
  const summary = document.getElementById("historySummary");
  const subChart = document.getElementById("subscriptionHistoryChart");

  if(!history){
    return;
  }

  // -------------------------------------------------------
  // GMP HISTORY
  // -------------------------------------------------------

  const gmpRows = (history.gmp_history || [])
    .filter(s =>
      s.value !== null &&
      s.value !== undefined &&
      Number.isFinite(Number(s.value))
    );

  const analytics = history.analytics || {};

  if(badge){
    badge.textContent =
      String(analytics.trend || "unknown")
        .replaceAll("_"," ")
        .toUpperCase();
  }

  if(summary){
    const current = analytics.current_gmp;
    const previous = analytics.previous_gmp;
    const high = analytics.highest_gmp;
    const low = analytics.lowest_gmp;
    const change = analytics.gmp_change;
    const totalChange = analytics.gmp_change_total;

    summary.innerHTML = `
      <div class="history-stat">
        <span>Current</span>
        <strong>${money(current)}</strong>
      </div>
      <div class="history-stat">
        <span>Previous</span>
        <strong>${money(previous)}</strong>
      </div>
      <div class="history-stat">
        <span>High</span>
        <strong>${money(high)}</strong>
      </div>
      <div class="history-stat">
        <span>Low</span>
        <strong>${money(low)}</strong>
      </div>
      <div class="history-stat">
        <span>Last Change</span>
        <strong class="${
          Number(change) > 0
            ? "history-up"
            : Number(change) < 0
              ? "history-down"
              : ""
        }">
          ${
            change === null || change === undefined
              ? "—"
              : `${Number(change) > 0 ? "+" : ""}₹${change}`
          }
        </strong>
      </div>
      <div class="history-stat">
        <span>Total Change</span>
        <strong class="${
          Number(totalChange) > 0
            ? "history-up"
            : Number(totalChange) < 0
              ? "history-down"
              : ""
        }">
          ${
            totalChange === null || totalChange === undefined
              ? "—"
              : `${Number(totalChange) > 0 ? "+" : ""}₹${totalChange}`
          }
        </strong>
      </div>
      <div class="history-stat">
        <span>Snapshots</span>
        <strong>${analytics.gmp_snapshot_count ?? gmpRows.length}</strong>
      </div>
    `;
  }

  if(chart){

    if(!gmpRows.length){

      chart.innerHTML =
        `<div class="empty">No GMP history available.</div>`;

    }else{

      const values =
        gmpRows.map(s => Number(s.value));

      const width = 900;
      const height = 250;
      const left = 52;
      const right = 20;
      const top = 18;
      const bottom = 34;

      const plotWidth =
        width - left - right;

      const plotHeight =
        height - top - bottom;

      const max =
        Math.max(...values, 1);

      const min =
        Math.min(...values, 0);

      const range =
        max - min || 1;

      const points =
        values.map((value,index) => ({
          x:
            left +
            (
              index /
              Math.max(values.length - 1,1)
            ) *
            plotWidth,

          y:
            top +
            (
              1 -
              (value - min) / range
            ) *
            plotHeight
        }));

      const line =
        points
          .map(p => `${p.x},${p.y}`)
          .join(" ");

      const area = [
        `${left},${height-bottom}`,
        ...points.map(
          p => `${p.x},${p.y}`
        ),
        `${left+plotWidth},${height-bottom}`
      ].join(" ");

      const grid =
        [0,.25,.5,.75,1]
          .map(level => {

            const y =
              top +
              level * plotHeight;

            const value =
              max -
              level * range;

            return `
              <line
                x1="${left}"
                y1="${y}"
                x2="${width-right}"
                y2="${y}"
                class="history-grid"
              />

              <text
                x="${left-8}"
                y="${y+4}"
                text-anchor="end"
                class="history-label"
              >
                ₹${Math.round(value)}
              </text>
            `;
          })
          .join("");

      const dots =
        points
          .map((point,index) => `
            <circle
              cx="${point.x}"
              cy="${point.y}"
              r="4"
              class="history-dot"
            >
              <title>
                ${formatDate(gmpRows[index].fetched_at)}
                · ₹${values[index]}
                ${
                  gmpRows[index].pct !== null &&
                  gmpRows[index].pct !== undefined
                    ? ` · ${gmpRows[index].pct}%`
                    : ""
                }
              </title>
            </circle>
          `)
          .join("");

      chart.innerHTML = `
        <svg
          viewBox="0 0 ${width} ${height}"
          preserveAspectRatio="none"
        >
          ${grid}

          <polygon
            points="${area}"
            class="history-area"
          />

          <polyline
            points="${line}"
            class="history-line"
          />

          ${dots}
        </svg>
      `;
    }
  }

  // -------------------------------------------------------
  // SUBSCRIPTION HISTORY
  // -------------------------------------------------------

  if(subChart){

    const subRows =
      history.subscription_history || [];

    const series = [
      {
        key:"overall",
        label:"Overall",
        cls:"overall"
      },
      {
        key:"qib",
        label:"QIB",
        cls:"qib"
      },
      {
        key:"nii",
        label:"NII",
        cls:"nii"
      },
      {
        key:"retail",
        label:"Retail",
        cls:"retail"
      }
    ];

    const availableSeries =
      series.filter(seriesItem =>
        subRows.some(row =>
          row[seriesItem.key] !== null &&
          row[seriesItem.key] !== undefined &&
          Number.isFinite(
            Number(row[seriesItem.key])
          )
        )
      );

    if(!subRows.length || !availableSeries.length){

      subChart.innerHTML =
        `<div class="empty">
          No subscription history available.
        </div>`;

    }else{

      const width = 900;
      const height = 250;
      const left = 52;
      const right = 20;
      const top = 18;
      const bottom = 34;

      const plotWidth =
        width - left - right;

      const plotHeight =
        height - top - bottom;

      const allValues = [];

      availableSeries.forEach(seriesItem => {
        subRows.forEach(row => {

          const value =
            row[seriesItem.key];

          if(
            value !== null &&
            value !== undefined &&
            Number.isFinite(Number(value))
          ){
            allValues.push(
              Number(value)
            );
          }

        });
      });

      const max =
        Math.max(...allValues, 1);

      const min = 0;

      const range =
        max - min || 1;

      const grid =
        [0,.25,.5,.75,1]
          .map(level => {

            const y =
              top +
              level * plotHeight;

            const value =
              max -
              level * range;

            return `
              <line
                x1="${left}"
                y1="${y}"
                x2="${width-right}"
                y2="${y}"
                class="history-grid"
              />

              <text
                x="${left-8}"
                y="${y+4}"
                text-anchor="end"
                class="history-label"
              >
                ${Number(value).toFixed(1)}x
              </text>
            `;
          })
          .join("");

      let lines = "";
      let dots = "";

      availableSeries.forEach(seriesItem => {

        const validIndexes =
          subRows
            .map((row,index) => ({
              row,
              index,
              value: row[seriesItem.key]
            }))
            .filter(item =>
              item.value !== null &&
              item.value !== undefined &&
              Number.isFinite(
                Number(item.value)
              )
            );

        if(!validIndexes.length){
          return;
        }

        const points =
          validIndexes.map((item,pointIndex) => ({
            x:
              left +
              (
                item.index /
                Math.max(subRows.length - 1,1)
              ) *
              plotWidth,

            y:
              top +
              (
                1 -
                (
                  Number(item.value) - min
                ) /
                range
              ) *
              plotHeight,

            item
          }));

        const line =
          points
            .map(point =>
              `${point.x},${point.y}`
            )
            .join(" ");

        lines += `
          <polyline
            points="${line}"
            class="sub-history-line ${seriesItem.cls}"
          />
        `;

        dots += points.map(point => `
          <circle
            cx="${point.x}"
            cy="${point.y}"
            r="4"
            class="sub-history-dot ${seriesItem.cls}"
          >
            <title>
              ${seriesItem.label}
              · ${point.item.value}x
              · ${formatDate(
                point.item.row.fetched_at
              )}
            </title>
          </circle>
        `).join("");
      });

      subChart.innerHTML = `
        <svg
          viewBox="0 0 ${width} ${height}"
          preserveAspectRatio="none"
        >
          ${grid}
          ${lines}
          ${dots}
        </svg>

        <div class="history-legend">
          ${availableSeries.map(seriesItem => `
            <span class="${seriesItem.cls}">
              <i></i>
              ${seriesItem.label}
            </span>
          `).join("")}
        </div>
      `;
    }
  }
}


function buildMechanicalVerdict(data, history){

  /*
   * IPO Quant V2 engine
   *
   * Score = market/demand signals only.
   * Data confidence is reported separately so missing NSE category data does
   * not get mistaken for weak demand and does not artificially add points.
   *
   * Current weights:
   *   GMP            30
   *   Subscription   25
   *   GMP Momentum   15
   *   Rating         10
   *   Anchor          5
   *   Timing          5
   *
   * Valuation is intentionally NOT scored yet because the current API does
   * not provide reliable P/E, EPS, PAT or valuation-multiple fields.
   */
  const analytics = history?.analytics || {};
  const signals = [];

  function addSignal(name, score, max, value, note, tone){
    if(score === null || score === undefined || max <= 0){
      return;
    }
    signals.push({name, score, max, value, note, tone});
  }

  const finite = value => Number.isFinite(Number(value));

  // 1) GMP — 30 points
  let gmpAvailable = false;
  if(finite(data.gmp_pct)){
    gmpAvailable = true;
    const pct = Number(data.gmp_pct);
    let score;
    if(pct >= 30) score = 30;
    else if(pct >= 20) score = 27;
    else if(pct >= 10) score = 22;
    else if(pct >= 5) score = 17;
    else if(pct >= 0) score = 10;
    else score = 3;

    const tone = pct >= 10 ? 'positive' : pct > 0 ? 'neutral' : 'negative';
    addSignal(
      'GMP', score, 30,
      `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`,
      pct >= 20 ? 'Strong grey-market premium' :
      pct >= 10 ? 'Supportive grey-market premium' :
      pct > 0 ? 'Small positive premium' :
      'No positive premium signal',
      tone
    );
  }else if(finite(data.gmp_value)){
    gmpAvailable = true;
    const gmp = Number(data.gmp_value);
    const score = gmp > 0 ? 16 : 7;
    addSignal(
      'GMP', score, 30,
      money(gmp),
      gmp > 0 ? 'Positive premium; percentage unavailable' : 'Flat or negative GMP',
      gmp > 0 ? 'neutral' : 'negative'
    );
  }

  // 2) Overall subscription — 25 points
  const sub = finite(data.sub_overall) ? Number(data.sub_overall) : null;
  if(sub !== null){
    const score = sub >= 10 ? 25 : sub >= 5 ? 21 : sub >= 2 ? 17 : sub >= 1 ? 12 : sub >= .5 ? 7 : 3;
    const tone = sub >= 2 ? 'positive' : sub >= 1 ? 'neutral' : 'negative';
    addSignal(
      'Subscription', score, 25, `${sub}x`,
      sub >= 10 ? 'Very strong overall demand' :
      sub >= 2 ? 'Strong overall demand' :
      sub >= 1 ? 'Issue is above 1x' :
      'Issue is below 1x',
      tone
    );
  }

  // 3) GMP momentum — 15 points
  const trend = String(analytics.trend || '').toLowerCase();
  const snapshotCount = Number(analytics.snapshot_count);
  let momentumAvailable = false;
  let momentumScore = null;
  let momentumTone = 'neutral';
  let momentumValue = 'Unknown';
  let momentumNote = 'No reliable historical direction yet';

  if(trend){
    momentumAvailable = true;
    if(trend.includes('up') || trend.includes('rise') || trend.includes('positive')){
      momentumScore = 15;
      momentumTone = 'positive';
      momentumValue = 'Rising';
      momentumNote = 'Recent GMP direction is improving';
    }else if(trend.includes('down') || trend.includes('fall') || trend.includes('negative')){
      momentumScore = 3;
      momentumTone = 'negative';
      momentumValue = 'Falling';
      momentumNote = 'Recent GMP direction is weakening';
    }else{
      momentumScore = 10;
      momentumTone = 'neutral';
      momentumValue = 'Stable';
      momentumNote = 'GMP is stable rather than accelerating';
    }
  }else if(Number.isFinite(snapshotCount) && snapshotCount >= 2){
    momentumAvailable = true;
    momentumScore = 8;
    momentumValue = 'Limited trend';
    momentumNote = 'Multiple snapshots exist, but no direction label was returned';
  }

  if(momentumAvailable){
    addSignal('GMP Momentum', momentumScore, 15, momentumValue, momentumNote, momentumTone);
  }

  // 4) Backend star rating — 10 points
  if(finite(data.star_rating)){
    const rating = Math.max(0, Math.min(5, Number(data.star_rating)));
    const score = rating / 5 * 10;
    const tone = rating >= 3.5 ? 'positive' : rating >= 2.5 ? 'neutral' : 'negative';
    addSignal('Rating', score, 10, `${rating.toFixed(1)}/5`, 'Backend rating signal', tone);
  }

  // 5) Anchor — 5 points
  if(data.anchor === true || data.anchor === false){
    addSignal(
      'Anchor', data.anchor ? 5 : 2, 5,
      data.anchor ? 'Yes' : 'No',
      data.anchor ? 'Anchor participation present' : 'No anchor participation found',
      data.anchor ? 'positive' : 'negative'
    );
  }

  // 6) Timing — 5 points. This is deliberately a small weight: an IPO being
  // near close should change urgency, not overwhelm its core signals.
  const parseDate = value => {
    const text = String(value || '').trim();
    if(!text) return null;
    const months = {
      jan:0,january:0,feb:1,february:1,mar:2,march:2,apr:3,april:3,
      may:4,jun:5,june:5,jul:6,july:6,aug:7,august:7,
      sep:8,sept:8,september:8,oct:9,october:9,nov:10,november:10,
      dec:11,december:11
    };
    let m = text.match(/^(\d{1,2})[-\/]([A-Za-z]+)[-\/](\d{2,4})$/);
    if(m){
      const month = months[m[2].toLowerCase()];
      if(month === undefined) return null;
      const year = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
      return new Date(year, month, Number(m[1]));
    }
    m = text.match(/^(\d{1,2})[-\/]([A-Za-z]+)$/);
    if(m){
      const month = months[m[2].toLowerCase()];
      if(month === undefined) return null;
      return new Date(new Date().getFullYear(), month, Number(m[1]));
    }
    m = text.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
    if(m) return new Date(Number(m[3]), Number(m[2])-1, Number(m[1]));
    const fallback = new Date(text);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  };

  const closeDate = parseDate(data.close_date);
  let timingScore = null;
  let timingValue = 'No flag';
  let timingNote = 'No immediate timing pressure';
  let timingTone = 'neutral';
  let daysToClose = null;

  const listingDateForTiming = parseDate(data.listing_date);

  if(closeDate){
    closeDate.setHours(0,0,0,0);
    const today = new Date();
    today.setHours(0,0,0,0);

    if(listingDateForTiming){
      listingDateForTiming.setHours(0,0,0,0);
    }

    // Once the listing date has arrived, timing is no longer an
    // application-window signal.
    if(listingDateForTiming && today >= listingDateForTiming){
      daysToClose = null;
      timingScore = 5;
      timingValue = 'Listed';
      timingNote = 'IPO has reached its listing date';
      timingTone = 'positive';
    }else{
      daysToClose = Math.round((closeDate - today) / 86400000);
      timingScore = daysToClose >= 0 && daysToClose <= 3 ? 5 : 4;
    if(daysToClose === 0){
      timingValue = 'Closing today';
      timingNote = 'High urgency — application window closes today';
      timingTone = 'negative';
    }else if(daysToClose === 1){
      timingValue = 'Closing tomorrow';
      timingNote = 'High urgency — application window is nearly closed';
      timingTone = 'negative';
    }else if(daysToClose > 1 && daysToClose <= 3){
      timingValue = `Closing in ${daysToClose}d`;
      timingNote = 'Application window is nearing close';
      timingTone = 'neutral';
    }else if(daysToClose > 3){
      timingValue = `${daysToClose}d to close`;
      timingNote = 'No immediate timing pressure';
      timingTone = 'positive';
      }else{
        timingValue = 'Closed';
        timingNote = 'Application window has passed';
        timingTone = 'negative';
      }
    }
  }

  if(timingScore !== null){
    addSignal('Timing', timingScore, 5, timingValue, timingNote, timingTone);
  }

  const maxScore = signals.reduce((sum,s) => sum + s.max, 0);
  const earned = signals.reduce((sum,s) => sum + s.score, 0);
  const score = maxScore ? Math.round((earned / maxScore) * 100) : null;

  // Confidence is independent of the score. Missing category subscription
  // values therefore reduce certainty, not the underlying demand score.
  let confidence = 0;
  if(gmpAvailable) confidence += 25;
  if(sub !== null) confidence += 25;
  if(momentumAvailable) confidence += snapshotCount >= 3 ? 20 : 12;
  if(finite(data.star_rating)) confidence += 10;
  if(data.anchor === true || data.anchor === false) confidence += 5;
  if(data.price !== null && data.price !== undefined && data.lot_size) confidence += 10;
  if(data.open_date && data.close_date) confidence += 5;
  confidence = Math.min(100, Math.round(confidence));

  // Category subscription data is important supporting evidence.
  // Missing QIB/NII/Retail must reduce confidence rather than becoming 0x.
  const categoryValues = [
    nullableNumber(data.sub_qib),
    nullableNumber(data.sub_nii),
    nullableNumber(data.sub_retail)
  ];

  const categoryAvailable = categoryValues.filter(value =>
    value !== null && value > 0
  ).length;

  if(categoryAvailable === 0){
    confidence = Math.min(confidence, 75);
  }else if(categoryAvailable === 1){
    confidence = Math.min(confidence, 85);
  }else if(categoryAvailable === 2){
    confidence = Math.min(confidence, 93);
  }

  let label = 'Insufficient data';
  let tone = 'mixed';
  if(score !== null){
    if(score >= 80){ label = 'Strong positive'; tone = 'positive'; }
    else if(score >= 65){ label = 'Positive'; tone = 'positive'; }
    else if(score >= 50){ label = 'Mixed'; tone = 'mixed'; }
    else { label = 'Weak'; tone = 'weak'; }
  }

  // Lifecycle-aware decision: never tell a user to APPLY after the
  // application window has closed or after the IPO has listed.
  const lifecycleStatus = getCurrentIPOStatus(data);

  let action = 'WAIT';
  let actionTone = 'neutral';
  if(lifecycleStatus === 'listed'){
    action = 'LISTED';
    actionTone = 'neutral';
  }else if(lifecycleStatus === 'closed'){
    action = 'CLOSED';
    actionTone = 'neutral';
  }else if(score !== null){
    if(score >= 75 && confidence >= 70){
      action = 'APPLY';
      actionTone = 'positive';
    }else if(score >= 60){
      action = 'WATCH';
      actionTone = 'neutral';
    }else{
      action = 'AVOID';
      actionTone = 'negative';
    }
  }

  return {
    signals, score, label, tone, coverage: maxScore,
    confidence, action, actionTone, lifecycleStatus,
    daysToClose, gmpAvailable, subAvailable: sub !== null,
    momentumAvailable
  };
}

function buildAnalysisV2(data, history, mechanical){
  const analytics = history?.analytics || {};
  const signals = mechanical?.signals || [];
  const positives = [];
  const risks = [];

  const gmpPct = Number(data.gmp_pct);
  const gmpValue = Number(data.gmp_value);
  const sub = Number(data.sub_overall);
  const premium = Number(data.estimated_listing_premium);
  const trend = String(analytics.trend || '').toLowerCase();

  if(Number.isFinite(gmpPct) && gmpPct >= 10){
    positives.push(`GMP is ${gmpPct.toFixed(2)}% above the issue price.`);
  }else if(Number.isFinite(gmpValue) && gmpValue > 0){
    positives.push(`The grey-market premium is positive at ${money(gmpValue)}.`);
  }

  if(Number.isFinite(sub) && sub >= 2){
    positives.push(`Overall subscription is ${sub}x, showing meaningful demand.`);
  }

  if(trend.includes('rising') || trend.includes('up')){
    positives.push('Recent GMP history is moving upward.');
  }

  if(data.anchor === true){
    positives.push('Anchor participation is present in the available snapshot.');
  }

  if(Number.isFinite(gmpPct) && gmpPct <= 0){
    risks.push('GMP is flat or negative, so the grey-market signal is not supportive.');
  }else if(Number.isFinite(gmpPct) && gmpPct < 5){
    risks.push(`GMP is only ${gmpPct.toFixed(2)}%, which is a relatively small premium.`);
  }

  if(Number.isFinite(sub) && sub < 1){
    risks.push(`Overall subscription is ${sub}x, meaning the issue is below 1x on the available snapshot.`);
  }else if(Number.isFinite(sub) && sub < 2){
    risks.push(`Overall subscription is ${sub}x, which is positive but not yet a strong demand signal.`);
  }

  if(trend.includes('falling') || trend.includes('down')){
    risks.push('Recent GMP history is moving downward.');
  }

  if(analytics.snapshot_count !== undefined && Number(analytics.snapshot_count) < 2){
    risks.push('Only one historical snapshot is available, so trend confidence is limited.');
  }

  if(!positives.length){
    positives.push('No strong positive signal is available in the current data.');
  }
  if(!risks.length){
    risks.push('Category-wise QIB/NII/Retail subscription data is available in the latest snapshot, so demand quality can be assessed across all subscription categories.');
  }

  const breakdown = signals.map(signal => ({
    name: signal.name,
    earned: Number(signal.score),
    max: Number(signal.max),
    pct: signal.max ? Math.max(0, Math.min(100, Number(signal.score) / Number(signal.max) * 100)) : 0
  }));

  return {positives, risks, breakdown};
}



function nullableNumber(value){
  if(value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}


function buildDecisionIntelligence(data, history, mechanical){
  const analytics = history?.analytics || {};
  const gmpPct = Number(data.gmp_pct);
  const gmpValue = Number(data.gmp_value);
  const sub = Number(data.sub_overall);
  const retail = nullableNumber(data.sub_retail);
  const qib = nullableNumber(data.sub_qib);
  const nii = nullableNumber(data.sub_nii);
  const trend = String(analytics.trend || '').toLowerCase();

  const listingScore = Number.isFinite(gmpPct)
    ? (gmpPct >= 30 ? 10 : gmpPct >= 20 ? 9 : gmpPct >= 10 ? 7.5 : gmpPct >= 5 ? 6 : gmpPct >= 0 ? 4 : 2)
    : (Number.isFinite(gmpValue) ? (gmpValue > 0 ? 6 : 4) : null);

  const demandScore = Number.isFinite(sub)
    ? (sub >= 10 ? 10 : sub >= 5 ? 9 : sub >= 2 ? 7.5 : sub >= 1 ? 6 : sub >= .5 ? 4 : 2)
    : null;

  const momentumScore = trend.includes('up') || trend.includes('rise') || trend.includes('positive')
    ? 10
    : trend.includes('down') || trend.includes('fall') || trend.includes('negative')
      ? 3
      : Number(analytics.snapshot_count) >= 2 ? 7 : null;

  const riskPoints = [];
  if(Number.isFinite(gmpPct) && gmpPct < 10) riskPoints.push('GMP support is limited');
  if(Number.isFinite(sub) && sub < 2) riskPoints.push('Overall demand is not yet strong');
  if(trend.includes('down') || trend.includes('fall')) riskPoints.push('GMP momentum is falling');
  if((trend === 'stable' || trend.includes('stable')) && Number.isFinite(gmpPct)) riskPoints.push('GMP is stable, not accelerating');
  if(Number.isFinite(retail) && retail < 1) riskPoints.push(`Retail demand is below 1x (${retail}x)`);
  if(Number.isFinite(qib) && qib < 1) riskPoints.push(`QIB demand is below 1x (${qib}x)`);
  if(data.anchor === false) riskPoints.push('No anchor participation found');
  if(analytics.snapshot_count !== undefined && Number(analytics.snapshot_count) < 2) riskPoints.push('Limited historical snapshots');

  let riskLevel = 'Moderate';
  if((mechanical?.score ?? 0) >= 80 && riskPoints.length <= 1) riskLevel = 'Low–Moderate';
  else if(riskPoints.length >= 4 || (mechanical?.score ?? 0) < 50) riskLevel = 'High';
  else if((mechanical?.score ?? 0) >= 75) riskLevel = 'Moderate';

  let summary = 'The available signals are strongly positive, but the application window has already closed, so this IPO is no longer actionable.';
  if(mechanical?.action === 'APPLY'){
    summary = 'The current GMP and demand signals clear the mechanical APPLY threshold, with the confidence level shown separately.';
  }else if(mechanical?.action === 'WATCH'){
    summary = 'The setup is promising but does not clear the stronger APPLY threshold on the available evidence.';
  }else if(mechanical?.action === 'AVOID'){
    summary = 'The current signal mix does not clear the mechanical entry threshold.';
  }

  const expectedProfit = (() => {
    if(!Number.isFinite(gmpValue) || !data.lot_size) return null;
    const match = String(data.lot_size).replace(/,/g,'').match(/\d+/);
    if(!match) return null;
    return Math.round(gmpValue * Number(match[0]));
  })();

  const parseDateForTiming = value => {
    const text = String(value || '').trim();
    if(!text) return null;
    const months = {
      jan:0,january:0,feb:1,february:1,mar:2,march:2,apr:3,april:3,
      may:4,jun:5,june:5,jul:6,july:6,aug:7,august:7,
      sep:8,sept:8,september:8,oct:9,october:9,nov:10,november:10,
      dec:11,december:11
    };
    let m = text.match(/^(\d{1,2})[-\/]([A-Za-z]+)[-\/](\d{2,4})$/);
    if(m){
      const month = months[m[2].toLowerCase()];
      const year = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
      if(month === undefined) return null;
      return new Date(year, month, Number(m[1]));
    }
    m = text.match(/^(\d{1,2})[-\/]([A-Za-z]+)$/);
    if(m){
      const month = months[m[2].toLowerCase()];
      if(month === undefined) return null;
      return new Date(new Date().getFullYear(), month, Number(m[1]));
    }
    m = text.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
    if(m) return new Date(Number(m[3]), Number(m[2])-1, Number(m[1]));
    const fallback = new Date(text);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  };

  const closeDate = parseDateForTiming(data.close_date);
  let daysToClose = null;
  let timingLabel = 'No immediate timing flag';
  let timingTone = 'positive';
  if(closeDate){
    closeDate.setHours(0,0,0,0);
    const today = new Date();
    today.setHours(0,0,0,0);
    daysToClose = Math.round((closeDate - today) / 86400000);
    if(daysToClose < 0){ timingLabel = 'Closing date has passed'; timingTone = 'warning'; }
    else if(daysToClose === 0){ timingLabel = 'Closing today'; timingTone = 'risk'; }
    else if(daysToClose === 1){ timingLabel = 'Closing tomorrow'; timingTone = 'warning'; }
    else if(daysToClose <= 3){ timingLabel = `Closing in ${daysToClose} days`; timingTone = 'warning'; }
  }

  const normalizeCategorySubscription = value => {
    const n = nullableNumber(value);
    return n === null || n <= 0 ? null : n;
  };

  const categoryRows = [
    ['QIB', normalizeCategorySubscription(data.sub_qib)],
    ['NII', normalizeCategorySubscription(data.sub_nii)],
    ['Retail', normalizeCategorySubscription(data.sub_retail)],
    ['Overall', nullableNumber(data.sub_overall)]
  ];

  const strongestReason = Number.isFinite(gmpPct) && gmpPct >= 20
    ? `GMP is ${gmpPct.toFixed(2)}% above the issue price`
    : Number.isFinite(sub) && sub >= 2
      ? `overall subscription is ${sub}x`
      : 'the available signals';

  const mainWatch = riskPoints.length
    ? riskPoints.slice(0,3).join(' · ')
    : 'No major negative signal was detected by this mechanical screen.';

  return {
    listingScore, demandScore, momentumScore, riskLevel, riskPoints,
    summary, expectedProfit, daysToClose, timingLabel, timingTone,
    categoryRows, strongestReason, mainWatch, retail, qib, nii
  };
}

function renderFinancialIntelligence(fin){
  if(!fin || !fin.available) return `<div class="financial-intelligence"><div class="financial-head"><div><div class="financial-title">Financial + Valuation Intelligence</div><div class="financial-subtitle">Offer-document financials and valuation metrics</div></div><div class="financial-badge">Unavailable</div></div><div class="financial-unavailable">${escapeHTML(fin?.reason || 'No verified financial data was returned for this IPO.')} Missing figures are shown as unavailable rather than estimated.</div></div>`;
  const v=fin.valuation||{}, a=fin.analysis||{}, rows=Array.isArray(fin.financials)?fin.financials:[];
  const n=x=>nullableNumber(x); const f=(x,s='')=>n(x)===null?'—':`${n(x)}${s}`;
  const table=rows.length?`<div class="financial-table-wrap"><table class="financial-table"><thead><tr><th>Period</th><th>Revenue</th><th>PAT</th><th>EBITDA</th><th>Net Worth</th><th>Debt</th><th>EPS (Pre)</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${escapeHTML(r.period||'—')}</td><td>${f(r.revenue)}</td><td>${f(r.pat)}</td><td>${f(r.ebitda)}</td><td>${f(r.net_worth)}</td><td>${f(r.borrowings)}</td><td>${f(r.eps)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="financial-unavailable">No financial statement table was returned.</div>';
  const cases=(items,risk)=>items?.length?items.map(x=>`<div class="financial-case-item"><span class="financial-dot ${risk?'risk':''}"></span><span>${escapeHTML(x)}</span></div>`).join(''):'<div class="financial-unavailable">No major signal identified.</div>';
  return `<div class="financial-intelligence"><div class="financial-head"><div><div class="financial-title">Financial + Valuation Intelligence</div><div class="financial-subtitle">Restated offer-document figures · ${escapeHTML(fin.as_of||'latest available period')}</div></div><div class="financial-badge ${a.score!==null&&a.score>=60?'positive':''}">${escapeHTML(a.label||'Financial read')}${a.score===null?'':` · ${a.score}/100`}</div></div><div class="financial-grid"><div class="block" style="padding:0;border:0"><div class="analysis-v2-title" style="margin-bottom:10px">Financial trend</div>${table}<div class="financial-kpis" style="margin-top:10px"><div class="financial-kpi"><span>Revenue Growth</span><strong>${f(a.revenue_growth,'%')}</strong></div><div class="financial-kpi"><span>PAT Growth</span><strong>${f(a.pat_growth,'%')}</strong></div><div class="financial-kpi"><span>ROE</span><strong>${f(v.ro_e,'%')}</strong></div><div class="financial-kpi"><span>ROCE</span><strong>${f(v.ro_ce,'%')}</strong></div><div class="financial-kpi"><span>Debt / Equity</span><strong>${f(v.debt_equity)}</strong></div><div class="financial-kpi"><span>EPS (Pre)</span><strong>${f(v.eps_pre_issue,' ₹')}</strong></div><div class="financial-kpi"><span>EPS (Post)</span><strong>${f(v.eps_post_issue,' ₹')}</strong></div></div></div><div class="block" style="padding:0;border:0"><div class="analysis-v2-title" style="margin-bottom:10px">Valuation</div><div class="financial-kpis"><div class="financial-kpi"><span>P/E Pre</span><strong>${f(v.pe_pre_issue,'x')}</strong></div><div class="financial-kpi"><span>P/E Post</span><strong>${f(v.pe_post_issue,'x')}</strong></div><div class="financial-kpi"><span>P/BV</span><strong>${f(v.pbv,'x')}</strong></div><div class="financial-kpi"><span>NAV / Share</span><strong>${f(v.nav_per_share,' ₹')}</strong></div><div class="financial-kpi"><span>EBITDA Margin</span><strong>${f(v.ebitda_margin,'%')}</strong></div><div class="financial-kpi"><span>PAT Margin</span><strong>${f(v.pat_margin,'%')}</strong></div></div><div class="financial-kpis" style="margin-top:8px"><div class="financial-kpi"><span>Market Cap</span><strong>${f(v.market_cap,' Cr')}</strong></div><div class="financial-kpi"><span>Peer Median P/E</span><strong>${f(v.peer_median_pe,'x')}</strong></div><div class="financial-kpi"><span>RO-NW</span><strong>${f(v.ro_nw,'%')}</strong></div></div></div></div><div class="financial-cases"><div class="financial-case"><div class="financial-case-title">Fundamental positives</div>${cases(a.positives,false)}</div><div class="financial-case"><div class="financial-case-title">Financial / valuation risks</div>${cases(a.risks,true)}</div></div><div class="financial-source">Source: ${escapeHTML(fin.source||'Offer-document data')}${fin.source_url?` · <a href="${escapeHTML(fin.source_url)}" target="_blank" rel="noopener noreferrer">view source</a>`:''} · Mechanical screen, not investment advice.</div></div>`;
}

function renderResult(data, history, financials){

  const gmp = data.gmp_value;
  const analytics = history?.analytics || {};
  const visibleStatus = getCurrentIPOStatus(data);
  const mechanical = buildMechanicalVerdict(data, history);
  const analysisV2 = buildAnalysisV2(data, history, mechanical);
  const decision = buildDecisionIntelligence(data, history, mechanical);
  const gmpPct = Number(data.gmp_pct);
  const sub = Number(data.sub_overall);

  const gmpClass =
    gmp === null || gmp === undefined
      ? ""
      : Number(gmp) >= 0 ? "gmp-positive" : "gmp-negative";

  const subscriptionRows = [
    ["QIB", nullableNumber(data.sub_qib), true],
    ["NII", nullableNumber(data.sub_nii), true],
    ["Retail", nullableNumber(data.sub_retail), true],
    ["Overall", nullableNumber(data.sub_overall), false]
  ]
  .map(([label,value,isCategory]) => {
    const unavailable = isCategory && (value === null || value === 0);
    const numeric = value === null ? null : Number(value);
    const width = Number.isFinite(numeric)
      ? Math.min(100, Math.max(0, Math.min(numeric,60) / 60 * 100))
      : 0;
    const displayValue = unavailable ? "—" : `${numeric}x`;
    const note = unavailable
      ? "No data returned"
      : numeric >= 10 ? "Very strong demand"
      : numeric >= 2 ? "Supportive demand"
      : numeric >= 1 ? "At or above 1x"
      : "Below 1x";
    return `
      <div class="subrow">
        <span>${label}</span>
        <span class="subtrack"><span class="subfill" style="width:${width}%"></span></span>
        <span style="text-align:right;color:var(--text)">${displayValue}</span>
      </div>`;
  }).join("");

  const scoreDisplay = mechanical.score === null ? "—" : mechanical.score;
  const scoreToneClass = mechanical.tone === "weak" ? "weak" : mechanical.tone;

  const signalCards = mechanical.signals.map(signal => `
    <div class="signal-card">
      <div class="signal-name">${signal.name}</div>
      <div class="signal-value signal-${signal.tone}">${escapeHTML(String(signal.value))}</div>
      <div class="signal-note">${escapeHTML(signal.note)}</div>
    </div>
  `).join("");

  const estimatedPrice = data.estimated_listing_price;
  const estimatedPremium = data.estimated_listing_premium;
  const lotInvestment = data.lot_investment;

  resultBox.innerHTML = `

    <div class="analysis-hero">
      <button type="button" class="analysis-back" id="backToDashboard">← Back to Dashboard</button>
      <div class="analysis-top">
        <div>
          <div class="analysis-kicker">IPO Quant Analysis</div>
          <div class="analysis-title">${escapeHTML(data.company)}</div>
          <div class="analysis-subtitle">
            ${plain(statusDisplay(visibleStatus))} · ${money(data.price)} issue price ·
            based on the latest available snapshot and historical signals
          </div>
        </div>

        <div>
          <div class="verdict-score ${scoreToneClass}">
            <strong>${scoreDisplay}</strong>
            <span>${escapeHTML(mechanical.label)}</span>
          </div>
          <div class="verdict-action-row">
            <span class="verdict-action verdict-action-${mechanical.actionTone}">${escapeHTML(mechanical.action)}</span>
            <span class="verdict-confidence">Confidence ${mechanical.confidence}%</span>
          </div>
        </div>
      </div>

      <div class="score-bar">
        <div class="score-bar-fill" style="width:${mechanical.score === null ? 0 : mechanical.score}%"></div>
      </div>

      <div class="signal-grid">
        ${signalCards || `<div class="empty" style="grid-column:1/-1">Not enough signals available for a mechanical score.</div>`}
      </div>

      <div class="quick-facts">
        <div class="quick-fact">
          <span>Est. Listing</span>
          <strong>${money(estimatedPrice)}</strong>
        </div>
        <div class="quick-fact">
          <span>Est. Premium</span>
          <strong>${estimatedPremium === null || estimatedPremium === undefined ? "—" : `${estimatedPremium}%`}</strong>
        </div>
        <div class="quick-fact">
          <span>Lot Investment</span>
          <strong>${money(lotInvestment)}</strong>
        </div>
        <div class="quick-fact">
          <span>Data Coverage</span>
          <strong>${analytics.snapshot_count ?? 0} snapshots</strong>
        </div>
      </div>

      <div class="signal-explanation">
        This score is a transparent screening model that explains both the positive and negative signals behind the score. Missing signals are excluded rather than treated as zero.
      </div>
    </div>

    <div class="analysis-v2-grid">
      <div class="analysis-v2-card">
        <div class="analysis-v2-title">Why this score?</div>
        ${analysisV2.breakdown.length ? analysisV2.breakdown.map(item => `
          <div class="score-breakdown-row">
            <span>${escapeHTML(item.name)}</span>
            <span class="score-breakdown-track"><span class="score-breakdown-fill" style="width:${item.pct}%"></span></span>
            <span style="text-align:right">${Math.round(item.earned)}/${Math.round(item.max)}</span>
          </div>
        `).join('') : '<div class="empty">No scoring signals available.</div>'}
        <div class="data-quality">
          The final score is normalized only across signals that are actually available. Missing data does not automatically receive zero points.
        </div>
      </div>

      <div class="analysis-v2-card">
        <div class="analysis-v2-title">Bull case</div>
        <div class="case-list">
          ${analysisV2.positives.map(text => `
            <div class="case-item"><span class="case-dot"></span><span>${escapeHTML(text)}</span></div>
          `).join('')}
        </div>
      </div>

      <div class="analysis-v2-card">
        <div class="analysis-v2-title">Risk case</div>
        <div class="case-list">
          ${analysisV2.risks.map(text => `
            <div class="case-item"><span class="case-dot risk-dot"></span><span>${escapeHTML(text)}</span></div>
          `).join('')}
        </div>
      </div>
    </div>


    <div class="decision-panel">
      <div class="decision-head">
        <div>
          <div class="decision-title">Decision Intelligence</div>
          <div class="decision-kicker">Final screening view</div>
        </div>
        <div class="decision-risk decision-risk-${decision.riskLevel === 'High' ? 'high' : decision.riskLevel === 'Moderate' ? 'moderate' : 'low'}">Risk: ${escapeHTML(decision.riskLevel)}</div>
      </div>

      <div class="decision-grid">
        <div class="decision-main">
          <div class="decision-v2-badge">
            <span class="verdict-action verdict-action-${mechanical.actionTone}">${escapeHTML(mechanical.action)}</span>
            <span class="action-label">Mechanical decision</span>
            <span class="confidence-label">Confidence ${mechanical.confidence}%<span class="confidence-track"><span class="confidence-fill" style="width:${mechanical.confidence}%"></span></span></span>
          </div>
          <div class="decision-verdict">${escapeHTML(mechanical.label)}</div>
          <div class="decision-summary">${escapeHTML(decision.summary)}</div>

          <div class="decision-final-strip">
            <div>
              <span>Main support</span>
              <strong>${escapeHTML(decision.strongestReason)}</strong>
            </div>
            <div>
              <span>Main watch</span>
              <strong>${escapeHTML(decision.mainWatch)}</strong>
            </div>
          </div>

          <div class="decision-metrics">
            <div class="decision-metric"><span>Listing Gain</span><strong>${decision.listingScore === null ? '—' : decision.listingScore.toFixed(1)}/10</strong></div>
            <div class="decision-metric"><span>Demand</span><strong>${decision.demandScore === null ? '—' : decision.demandScore.toFixed(1)}/10</strong></div>
            <div class="decision-metric"><span>GMP Momentum</span><strong>${decision.momentumScore === null ? '—' : decision.momentumScore.toFixed(1)}/10</strong></div>
            <div class="decision-metric"><span>Confidence</span><strong>${mechanical.confidence}%</strong></div>
          </div>

          ${decision.expectedProfit !== null ? `<div class="decision-note">If the current GMP were reflected at listing, the indicative GMP component would be about <strong>${money(decision.expectedProfit)}</strong> per lot. This is only a GMP-based scenario, not a guaranteed profit.</div>` : ''}
        </div>

        <div class="decision-side">
          <div class="decision-side-title">Signal strength</div>
          <div class="decision-bars">
            ${[['Listing Gain',decision.listingScore],['Demand',decision.demandScore],['Momentum',decision.momentumScore]].filter(x=>x[1]!==null).map(([name,value])=>`<div class="decision-bar-row"><span>${name}</span><span class="decision-track"><span class="decision-fill" style="width:${Math.max(0,Math.min(100,value*10))}%"></span></span><strong>${value.toFixed(1)}</strong></div>`).join('')}
          </div>

          <div class="decision-side-title" style="margin-top:16px">Risk radar</div>
          <div class="decision-radar">
            <div class="radar-item ${Number.isFinite(gmpPct) && gmpPct >= 10 ? 'radar-positive' : 'radar-warning'}"><span class="radar-label">GMP</span>${Number.isFinite(gmpPct) ? `${gmpPct.toFixed(2)}% premium` : 'No GMP % data'}</div>
            <div class="radar-item ${Number.isFinite(sub) && sub >= 2 ? 'radar-positive' : 'radar-warning'}"><span class="radar-label">Demand</span>${Number.isFinite(sub) ? `${sub}x overall` : 'No overall data'}</div>
            <div class="radar-item ${decision.riskPoints.some(x=>x.toLowerCase().includes('stable')) ? 'radar-warning' : decision.momentumScore !== null && decision.momentumScore >= 8 ? 'radar-positive' : 'radar-warning'}"><span class="radar-label">Momentum</span>${escapeHTML(analytics.trend || 'Unknown')}</div>
            <div class="radar-item radar-${decision.timingTone}"><span class="radar-label">Timing</span>${escapeHTML(decision.timingLabel)}</div>
          </div>
        </div>
      </div>

      <div class="decision-categories">
        <div class="decision-side-title">Subscription by category</div>
        <div class="category-grid">
          ${decision.categoryRows.map(([label,value]) => {
            const numeric = value === null || value === undefined ? null : Number(value);
            const isCategory = label !== 'Overall';
            const unavailable =
              isCategory &&
              (numeric === null || !Number.isFinite(numeric) || numeric <= 0);
            const available =
              !unavailable &&
              numeric !== null &&
              Number.isFinite(numeric);
            const width = available
              ? Math.min(100, Math.max(0, Math.min(numeric,60) / 60 * 100))
              : 0;
            const tone =
              !available ? 'neutral' :
              numeric >= 2 ? 'positive' :
              numeric >= 1 ? 'warning' : 'risk';
            const displayValue = available ? `${numeric}x` : '—';
            const note = !available
              ? 'No data returned'
              : numeric >= 10 ? 'Very strong demand'
              : numeric >= 2 ? 'Supportive demand'
              : numeric >= 1 ? 'At or above 1x'
              : 'Below 1x';
            return `<div class="category-card">
              <div class="category-top"><span>${label}</span><strong>${displayValue}</strong></div>
              <div class="category-track"><span class="category-fill category-${tone}" style="width:${width}%"></span></div>
              <div class="category-note">${note}</div>
            </div>`;
          }).join('')}
        </div>
      </div>

      <div class="decision-bottom">
        <div><strong>Verdict hierarchy:</strong> ${escapeHTML(mechanical.action)} · Score ${scoreDisplay}/100 · ${escapeHTML(mechanical.label)} · Risk ${escapeHTML(decision.riskLevel)}</div>
        <div><strong>Timing:</strong> ${escapeHTML(decision.timingLabel)}</div>
        <div><strong>Watch:</strong> ${escapeHTML(decision.mainWatch)}</div>
        <div class="engine-note"><strong>Engine V5:</strong> Confidence ${mechanical.confidence}% · financial and valuation data are shown separately and are not included in the core IPO score.</div>
      </div>
    </div>

    <details class="methodology">
      <summary>How the IPO Quant score is calculated</summary>
      <div class="methodology-body">
        V5 weights GMP 30 points, overall subscription 25, GMP momentum 15, backend rating 10, anchor participation 5, and timing 5. The score is normalized to 100 using only available signals. V5 keeps confidence separate from the score and reduces confidence when QIB/NII/Retail category data is missing. Category data is never converted into fake 0x demand. Status is calculated from the IPO dates, with Closing Soon meaning the issue is currently open and closes today or tomorrow. Financial and valuation metrics are displayed from the available offer-document source data. They are kept separate from the core IPO score and are not used as a scoring input. APPLY/WATCH/AVOID is a mechanical screening output, not investment advice.
      </div>
    </details>

    <div class="result-header" style="margin-top:14px">
      <div class="result-label">IPO Quant</div>
      <div class="stars">${starsHTML(data.star_rating)}</div>
      ${data.gmp_rating_flames ? `<div class="flames">${"🔥".repeat(Math.min(Number(data.gmp_rating_flames),5))}</div>` : ""}
      <div class="company-result">${escapeHTML(data.company)}</div>
      <span class="status-pill">${plain(data.status)}</span>
    </div>

    <div class="ipo-info-strip" aria-label="IPO key details">
      <div class="ipo-info-item">
        <div class="ipo-info-label">GMP</div>
        <div class="ipo-info-value ${gmp !== null && gmp !== undefined && Number(gmp) < 0 ? "gmp-negative" : "gmp-positive"}">${gmp !== null && gmp !== undefined ? `${Number(gmp) >= 0 ? "+" : ""}₹${gmp}` : "—"}</div>
      </div>
      <div class="ipo-info-item">
        <div class="ipo-info-label">Rating</div>
        <div class="ipo-info-value rating">${data.star_rating ? `${data.star_rating} ★` : "—"}</div>
      </div>
      <div class="ipo-info-item">
        <div class="ipo-info-label">Price / Share</div>
        <div class="ipo-info-value">${money(data.price)}</div>
      </div>
      <div class="ipo-info-item">
        <div class="ipo-info-label">IPO Size</div>
        <div class="ipo-info-value">${plain(data.ipo_size)}</div>
      </div>
      <div class="ipo-info-item">
        <div class="ipo-info-label">Open</div>
        <div class="ipo-info-value">${formatIPODate(data.open_date)}</div>
      </div>
      <div class="ipo-info-item">
        <div class="ipo-info-label">Close</div>
        <div class="ipo-info-value">${formatIPODate(data.close_date)}</div>
      </div>
      <div class="ipo-info-item">
        <div class="ipo-info-label">BoA</div>
        <div class="ipo-info-value">${formatIPODate(data.allotment_date)}</div>
      </div>
      <div class="ipo-info-item">
        <div class="ipo-info-label">Listing</div>
        <div class="ipo-info-value">${formatIPODate(data.listing_date)}</div>
      </div>
      <div class="ipo-info-item">
        <div class="ipo-info-label">Updated</div>
        <div class="ipo-info-value">${formatDate(data.fetched_at)}</div>
      </div>
    </div>

    <div class="detail-grid">
      ${gmp !== null && gmp !== undefined ? `
        <div class="block">
          <p class="block-title">Grey Market Premium</p>
          <div class="gmp-main">
            <div>
              <div class="gmp-big ${gmpClass}">${Number(gmp) >= 0 ? "+" : ""}₹${gmp}</div>
              <div class="gmp-pct">${data.gmp_pct !== null && data.gmp_pct !== undefined ? `${data.gmp_pct}% of issue price` : "Percentage unavailable"}</div>
            </div>
            <div class="gmp-range">
              ${data.gmp_range_low !== null && data.gmp_range_low !== undefined ? `Range<br>₹${data.gmp_range_low} – ₹${data.gmp_range_high}` : "No range"}
            </div>
          </div>
          <div class="gmp-asof">As of ${plain(data.gmp_as_of)} · Anchor: ${data.anchor === true ? "Yes" : data.anchor === false ? "No" : "Unknown"}</div>
        </div>` : ""}

      ${analytics ? `
        <div class="block">
          <p class="block-title">GMP Analytics</p>
          <div class="analytics">
            <div class="metric"><div class="metric-label">Current</div><div class="metric-value">${money(analytics.current_gmp)}</div></div>
            <div class="metric"><div class="metric-label">High</div><div class="metric-value">${money(analytics.highest_gmp)}</div></div>
            <div class="metric"><div class="metric-label">Low</div><div class="metric-value">${money(analytics.lowest_gmp)}</div></div>
            <div class="metric"><div class="metric-label">Trend</div><div class="metric-value">${plain(analytics.trend)}</div></div>
          </div>
          <div style="margin-top:10px;color:var(--muted);font-size:10px">
            ${analytics.snapshot_count ?? 0} historical snapshots · GMP change: ${money(analytics.gmp_change)} · total change: ${money(analytics.gmp_change_total)}
          </div>
        </div>` : ""}

      ${subscriptionRows ? `
        <div class="block">
          <p class="block-title">Subscription</p>
          <div class="subrows">${subscriptionRows}</div>
        </div>` : ""}

      <div class="block">
        <p class="block-title">IPO Details</p>
        <div style="display:grid;gap:10px;font-size:12px">
          <div><span style="color:var(--muted)">IPO Size</span><strong style="float:right">${plain(data.ipo_size)}</strong></div>
          <div><span style="color:var(--muted)">Lot Size</span><strong style="float:right">${plain(data.lot_size)}</strong></div>
          <div><span style="color:var(--muted)">Listing Date</span><strong style="float:right">${plain(data.listing_date)}</strong></div>
          <div><span style="color:var(--muted)">Estimated Listing</span><strong style="float:right">${money(estimatedPrice)}</strong></div>
          <div><span style="color:var(--muted)">Estimated Premium</span><strong style="float:right">${estimatedPremium === null || estimatedPremium === undefined ? "—" : `${estimatedPremium}%`}</strong></div>
        </div>
      </div>
    </div>

    ${history?.snapshots?.length ? `
      <div class="block history-card">
        <div class="history-head">
          <div>
            <p class="block-title" style="margin-bottom:4px">Grey Market Premium History</p>
            <div class="section-subtitle">Historical grey-market premium snapshots</div>
          </div>
          <div class="history-badge" id="historyTrendBadge">—</div>
        </div>
        <div class="history-chart" id="historyChart"><div class="empty">Loading chart…</div></div>
        <div class="history-summary" id="historySummary"></div>
      </div>
    ` : ""}

    ${history?.subscription_history?.length ? `
      <div class="block history-card">
        <div class="history-head">
          <div>
            <p class="block-title" style="margin-bottom:4px">Subscription History</p>
            <div class="section-subtitle">How demand changed across snapshots</div>
          </div>
        </div>
        <div class="subscription-history-chart" id="subscriptionHistoryChart"><div class="empty">Loading chart…</div></div>
        <div class="history-note">Only categories actually returned by the scraper are plotted.</div>
      </div>
    ` : ""}

    ${renderFinancialIntelligence(financials)}

    <div class="block verdict">
      <p class="block-title">Backend Verdict</p>
      <p class="verdict-text">${plain(data.verdict)}</p>
      <div class="confidence">Confidence: ${mechanical.confidence}% · fetched ${formatDate(data.fetched_at)}</div>
    </div>

  `;

  resultBox.classList.add("show");

  const goToDashboard = () => {
    resultBox.classList.remove("show");
    resultBox.innerHTML = "";
    errorBox.classList.remove("show");
    input.value = "";
    window.scrollTo({top:0, behavior:"smooth"});
  };

  const backButton = document.getElementById("backToDashboard");
  if(backButton){
    backButton.addEventListener("click", goToDashboard);
  }

  const brandHome = document.getElementById("brandHome");
  if(brandHome){
    brandHome.addEventListener("click", goToDashboard);
    brandHome.addEventListener("keydown", (event) => {
      if(event.key === "Enter" || event.key === " "){
        event.preventDefault();
        goToDashboard();
      }
    });
  }

  renderHistoryCharts(history);

  resultBox.scrollIntoView({behavior:"smooth",block:"start"});
}


function openCompanyAnalysis(company){

  const name = String(company || "").trim();

  if(!name){
    return;
  }

  input.value = name;
  closeSuggestions();
  rateIPO(true);
}


async function rateIPO(scrollToResult = false){

  const company =
    input.value.trim();


  if(!company){

    errorBox.textContent =
      "Enter an IPO/company name first.";

    errorBox.classList.add("show");

    return;
  }


  errorBox.classList.remove("show");

  resultBox.classList.remove("show");

  btn.disabled = true;

  statusBox.classList.add("show");


  try{

    const response =
      await fetch(
        `/api/ipo/${encodeURIComponent(company)}`
      );


    if(!response.ok){

      throw new Error(
        `Server returned ${response.status}`
      );

    }


    const data =
      await response.json();


    let history = null;
    let financials = null;

    const historyPromise = fetch(`/api/ipo/${encodeURIComponent(company)}/history`).then(async r => r.ok ? await r.json() : null).catch(() => null);
    const financialPromise = fetch(`/api/ipo/${encodeURIComponent(company)}/financials`).then(async r => r.ok ? await r.json() : null).catch(() => null);
    [history, financials] = await Promise.all([historyPromise, financialPromise]);

    renderResult(data, history, financials);

    if(scrollToResult){
      setTimeout(() => {
        resultBox.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      }, 50);
    }


  }catch(error){

    errorBox.textContent =
      "Something went wrong: " +
      error.message;

    errorBox.classList.add("show");

  }finally{

    statusBox.classList.remove("show");

    btn.disabled = false;

  }

}


input.addEventListener("input", () => {
  updateSuggestions(input.value);
});

input.addEventListener("keydown", event => {
  if(!searchSuggestions.classList.contains("show")){
    return;
  }

  if(event.key === "ArrowDown"){
    event.preventDefault();
    if(suggestionItems.length){
      activeSuggestion = (activeSuggestion + 1) % suggestionItems.length;
      updateSuggestionActive();
    }
    return;
  }

  if(event.key === "ArrowUp"){
    event.preventDefault();
    if(suggestionItems.length){
      activeSuggestion = activeSuggestion <= 0
        ? suggestionItems.length - 1
        : activeSuggestion - 1;
      updateSuggestionActive();
    }
    return;
  }

  if(event.key === "Enter" && activeSuggestion >= 0){
    event.preventDefault();
    const item = suggestionItems[activeSuggestion];
    if(item){
      input.value = item.company;
      closeSuggestions();
      rateIPO();
    }
  }

  if(event.key === "Escape"){
    closeSuggestions();
  }
});

document.addEventListener("click", event => {
  if(!event.target.closest(".search-wrap")){
    closeSuggestions();
  }
});

btn.addEventListener(
  "click",
  rateIPO
);



/* Load dashboard immediately */

loadDashboard();

