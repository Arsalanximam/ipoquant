
(function () {
    "use strict";

    const valid = v =>
        typeof v === "number" && Number.isFinite(v);

    const fmt = v => valid(v)
        ? v.toLocaleString("en-IN", {
            maximumFractionDigits: 2
        }) : "Unavailable";

    const pct = v => valid(v)
        ? fmt(v) + "%" : "Unavailable";

    const esc = v => String(v ?? "").replace(
        /[&<>"']/g,
        c => ({
            "&":"&amp;", "<":"&lt;", ">":"&gt;",
            '"':"&quot;", "'":"&#39;"
        })[c]
    );

    const name = v => String(v || "Unknown IPO")
        .replace(/\s+(?:IPO|NSE SME|BSE SME)(?:\s+[OCU])?$/i,"");

    async function request(url) {
        const controller = new AbortController();
        const timer = setTimeout(
            () => controller.abort(),15000
        );

        try {
            const response = await fetch(url,{
                signal:controller.signal
            });

            if (!response.ok) throw Error(response.status);
            return await response.json();
        } finally {
            clearTimeout(timer);
        }
    }

    function start() {
        if (document.getElementById("iv62Terminal")) return;

        const wrap = document.querySelector(".wrap");
        if (!wrap) return;

        const root = document.createElement("section");
        root.id = "iv62Terminal";
        root.className = "iq141-page iv8-workspace-hidden";
        root.dataset.iv8Workspace = "analytics";

        root.innerHTML = `
            <div class="iq141-heading">
                <div>
                    <small>IPO QUANT / ANALYTICS</small>
                    <h1>IPO Market Analytics</h1>
                    <p>Explore premiums, investor demand
                    and historical listing performance.</p>
                </div>
                <button id="iq141Reload">Refresh</button>
            </div>

            <div class="iq141-grid">
                <section class="iq141-panel">
                    <h2>Grey Market Premium</h2>
                    <p>Unofficial premium as a percentage
                    of the IPO issue price.</p>

                    <div class="iq141-controls">
                        <input id="iq141Search"
                            placeholder="Find an IPO"
                            aria-label="Find an IPO">
                        <select id="iq141Unit"
                            aria-label="Premium unit">
                            <option value="pct">Percentage</option>
                            <option value="value">Rupees</option>
                        </select>
                    </div>

                    <div id="iq141Premium">Loading...</div>
                </section>

                <details open class="iq141-panel iq141-history">
                <summary style="cursor:pointer;font-size:18px;font-weight:600">Past IPO Listing Performance</summary>
                <p>See whether past IPOs listed above or below their unofficial grey market estimates.</p>

                <div class="iq141-controls">
                    <input id="iq141HistorySearch"
                        placeholder="Search historical IPOs"
                        aria-label="Search historical IPOs">
                    <select id="iq141HistoryPeriod" aria-label="Listing period">
        <option value="14">Last 14 days</option>
        <option value="30">Last 30 days</option>
        <option value="all">All records</option>
    </select>
    <select id="iq141HistorySort"
                        aria-label="Sort historical records">
                        <option value="recent">Most recent</option>
                        <option value="error">Largest estimation error</option>
                        <option value="return">Highest actual return</option>
                    </select>
                </div>

                <div class="iq150-legend">
        <span>Gold: estimated return</span>
        <span>Green/red: actual gain/loss</span>
        <small>Bar length represents absolute return size.</small>
    </div>
    <div id="iq141History">Loading...</div>
                <button id="iq141More" hidden>
                    Show more records
                </button>
            </details>
<section class="iq141-panel">
                    <h2>Investor Subscription Demand</h2>
                    <p>Shares applied for relative to shares
                    offered. 5x means five times the offer quantity.</p>
                    <div id="iq141Demand">Loading...</div>
                </section>

                <section class="iq141-panel">
                    <h2>Recorded Premium Movements</h2>
                    <p>Increases and decreases between
                    recorded premium observations.</p>
                    <div id="iq141Movement">Loading...</div>
                </section>

                <section class="iq141-panel">
                    <h2>How Accurate Were GMP Estimates?</h2>
                    <p>Historical estimates compared with
                    actual listing-day opening returns.</p>
                    <div id="iq141Accuracy">Loading...</div>
                </section>
            </div>



            <p class="iq141-note">
                GMP is unofficial and does not guarantee
                listing returns. Recorded figures are not
                independently verified.
            </p>
        `;

        const footer = wrap.querySelector(".developed-by");
        if (footer) footer.before(root);
        else wrap.append(root);

        const el = id => root.querySelector("#" + id);

        let ipos = [];
        let records = [];
        let limit = 10000;
        let busy = false;
        let loaded = false;

        const empty = message =>
            `<div class="iq141-empty">${esc(message)}</div>`;

        function renderPremium() {
            const unit = el("iq141Unit").value;
            const query = el("iq141Search").value
                .trim().toLowerCase();

            const field = unit === "pct"
                ? "gmp_pct" : "gmp_value";

            const rows = ipos.filter(r =>
                valid(r[field]) &&
                name(r.company).toLowerCase().includes(query)
            ).sort((a,b) => b[field] - a[field]);

            if (!rows.length) {
                el("iq141Premium").innerHTML =
                    empty("No matching premium data.");
                return;
            }

            const max = Math.max(
                1,...rows.map(r => Math.abs(r[field]))
            );

            el("iq141Premium").innerHTML =
                `<div class="iq141-scroll">` +
                rows.map(r => {
                    const v = r[field];
                    const width = Math.abs(v)/max*100;

                    return `
                        <div class="iq141-bar-row">
                            <div class="iq141-bar-label">
                                <span>${esc(name(r.company))}</span>
                                <strong class="${v<0?"iq141-red":""}">
                                    ${unit==="pct"
                                        ? pct(v)
                                        : "\u20B9"+fmt(v)}
                                </strong>
                            </div>
                            <div class="iq141-track">
                                <div class="${v<0?"negative":""}"
                                    style="width:${width}%"></div>
                            </div>
                        </div>
                    `;
                }).join("") + `</div>
                <small>${rows.length} matching IPOs.
                Recorded values, not live quotes.</small>`;
        }

        function renderDemand() {
            const rows = ipos.filter(r =>
                valid(r.sub_overall) && r.sub_overall >= 0
            ).sort((a,b) =>
                b.sub_overall-a.sub_overall
            );

            if (!rows.length) {
                el("iq141Demand").innerHTML =
                    empty("Subscription data is unavailable.");
                return;
            }

            const full = rows.filter(
                r => r.sub_overall >= 1
            ).length;

            const values = rows.map(r=>r.sub_overall)
                .sort((a,b)=>a-b);

            const mid = Math.floor(values.length/2);

            const median = values.length%2
                ? values[mid]
                : (values[mid-1]+values[mid])/2;

            el("iq141Demand").innerHTML = `
                <div class="iq141-metrics">
                    <div>
                        <small>Fully subscribed</small>
                        <strong>${full}/${rows.length}</strong>
                    </div>
                    <div>
                        <small>Median subscription</small>
                        <strong>${fmt(median)}x</strong>
                    </div>
                </div>

                <div class="iq141-scroll">
                    ${rows.map(r=>`
                        <div class="iq141-demand-row">
                            <span>${esc(name(r.company))}</span>
                            <strong class="${
                                r.sub_overall>=1
                                ?"iq141-green":"iq141-muted"
                            }">${fmt(r.sub_overall)}x</strong>
                        </div>
                    `).join("")}
                </div>

                <small>Subscription available for
                ${rows.length} of ${ipos.length} IPOs.
                Demand alone does not establish investment quality.</small>
            `;
        }

        function renderMovement(m) {
            if (!m || !valid(m.increases)
                || !valid(m.decreases)
                || m.increases < 0 || m.decreases < 0) {

                el("iq141Movement").innerHTML =
                    empty("Premium movement data is unavailable.");
                return;
            }

            const total = m.increases + m.decreases;

            if (!total) {
                el("iq141Movement").innerHTML =
                    empty("No directional changes recorded.");
                return;
            }

            const up = m.increases/total*100;
            const down = m.decreases/total*100;

            el("iq141Movement").innerHTML = `
                <div class="iq141-metrics">
                    <div>
                        <small>Premium increases</small>
                        <strong class="iq141-green">
                            ${fmt(m.increases)}
                        </strong>
                    </div>
                    <div>
                        <small>Premium decreases</small>
                        <strong class="iq141-red">
                            ${fmt(m.decreases)}
                        </strong>
                    </div>
                </div>

                <div class="iq141-split">
                    <div style="width:${up}%"></div>
                    <div style="width:${down}%"></div>
                </div>

                <div class="iq141-bar-label">
                    <span>${pct(up)} increased</span>
                    <span>${pct(down)} decreased</span>
                </div>

                <p>${fmt(total)} recorded directional changes.
                One company may contribute multiple observations.</p>
            `;
        }

        function renderAccuracy(a) {
            if (!a || !valid(a.matched_records)
                || a.matched_records <= 0) {

                el("iq141Accuracy").innerHTML =
                    empty("Insufficient matched historical records.");
                return;
            }

            el("iq141Accuracy").innerHTML = `
                <div class="iq141-metrics">
                    <div>
                        <small>Direction accuracy</small>
                        <strong>${pct(a.direction_accuracy_pct)}</strong>
                    </div>
                    <div>
                        <small>Average absolute error</small>
                        <strong>${
                            valid(a.mean_absolute_error_pp)
                            ? fmt(a.mean_absolute_error_pp)+" pp"
                            : "Unavailable"
                        }</strong>
                    </div>
                </div>

                <p>Based on ${fmt(a.matched_records)}
                matched historical records.</p>

                <p>${
                    valid(a.mean_absolute_error_pp)
                    ? "The estimates differed from actual opening returns by an average of "
                        +fmt(a.mean_absolute_error_pp)
                        +" percentage points."
                    : "Average estimation error is unavailable."
                }</p>

                <small>Direction accuracy describes historical
                agreement in direction, not future prediction probability.</small>
            `;
        }

        function renderHistory() {
            const query = el("iq141HistorySearch").value
                .trim().toLowerCase();

            const sort = el("iq141HistorySort").value;

            const period = el("iq141HistoryPeriod").value;

            const today = new Intl.DateTimeFormat("en-CA", {
                timeZone:"Asia/Kolkata",
                year:"numeric",
                month:"2-digit",
                day:"2-digit"
            }).formatToParts(new Date());

            const parts = Object.fromEntries(
                today.map(p => [p.type,p.value])
            );

            const end = Date.UTC(
                Number(parts.year),
                Number(parts.month)-1,
                Number(parts.day)
            );

            const start = end -
                (Number(period)-1)*86400000;

            const rows = records.filter(r => {
                const date = Date.parse(r.listing_date);

                const inPeriod = period === "all" ||
                    (Number.isFinite(date) &&
                     date >= start && date <= end);

                return inPeriod &&
                    name(r.company).toLowerCase().includes(query);
            });

            if (sort === "error") {
                rows.sort((a,b) =>
                    (b.absolute_error_pp ?? -Infinity) -
                    (a.absolute_error_pp ?? -Infinity)
                );
            } else if (sort === "return") {
                rows.sort((a,b) =>
                    (b.actual_open_return_pct ?? -Infinity) -
                    (a.actual_open_return_pct ?? -Infinity)
                );
            } else {
                rows.sort((a,b) =>
                    (Date.parse(b.listing_date)||0) -
                    (Date.parse(a.listing_date)||0)
                );
            }

            el("iq141More").hidden = rows.length <= limit;

            if (!rows.length) {
                el("iq141History").innerHTML =
                    empty("No matching listing records in this period. Select All records to explore older listings.");
                return;
            }

            el("iq141History").innerHTML = `
                <div class="iq141-table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Company</th>
                                <th>Listing date</th>
                                <th>Estimated gain/loss</th>
                                <th>Actual listing gain/loss</th>
                                <th>Listing performance</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rows.slice(0,limit).map(r=>`
                                <tr>
                                    <td>${esc(name(r.company).replace(/\b[a-z]/g,c=>c.toUpperCase()))}</td>
                                    <td>${esc(Number.isFinite(Date.parse(r.listing_date)) ? new Date(r.listing_date).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}) : "Unavailable")}</td>
                                    <td>${pct(r.estimated_return_pct)}</td>
                                    <td class="${
                                        valid(r.actual_open_return_pct)
                                        ? r.actual_open_return_pct<0
                                            ?"iq141-red":"iq141-green"
                                        :"iq141-muted"
                                    }">${pct(r.actual_open_return_pct)}
    ${valid(r.estimated_return_pct) &&
      valid(r.actual_open_return_pct) ? `
        <div class="iq150-comparison"
             aria-label="Estimated and actual return comparison">
            <div class="iq150-estimate"
                style="width:${Math.abs(r.estimated_return_pct) /
                    Math.max(1,Math.abs(r.estimated_return_pct),
                    Math.abs(r.actual_open_return_pct))*100}%">
            </div>
            <div class="iq150-actual ${r.actual_open_return_pct<0?'loss':''}"
                style="width:${Math.abs(r.actual_open_return_pct) /
                    Math.max(1,Math.abs(r.estimated_return_pct),
                    Math.abs(r.actual_open_return_pct))*100}%">
            </div>
        </div>` : ""}
    </td>
                                    <td>${
                                        valid(r.estimated_return_pct) && valid(r.actual_open_return_pct)
                                        ? r.actual_open_return_pct > r.estimated_return_pct
                                            ? "Above estimate"
                                            : r.actual_open_return_pct < r.estimated_return_pct
                                                ? "Below estimate"
                                                : "Matched estimate"
                                        : "Unavailable"
                                    }</td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                </div>
                <small>Showing ${Math.min(limit,rows.length)}
                of ${rows.length} matching records.</small>
            `;
        }

        async function load() {
            if (busy) return;

            busy = true;
            el("iq141Reload").disabled = true;
            el("iq141Reload").textContent = "Loading...";

            try {
                const results = await Promise.allSettled([
                    request("/api/ipos"),
                    request("/api/market/gmp-movements?limit=5000"),
                    request("/api/research/historical-accuracy")
                ]);

                const [i,m,a] = results.map(r =>
                    r.status==="fulfilled" ? r.value : null
                );

                ipos = Array.isArray(i) ? i :
                    Array.isArray(i?.ipos) ? i.ipos : [];

                records = Array.isArray(a?.records)
                    ? a.records : [];

                renderPremium();
                renderDemand();
                renderMovement(m);
                renderAccuracy(a);
                renderHistory();

                loaded = true;

            } catch(error) {
                console.error("Analytics:",error);

                ["Premium","Demand","Movement",
                 "Accuracy","History"].forEach(key=>{
                    el("iq141"+key).innerHTML =
                        empty("Unable to display this data.");
                });

            } finally {
                busy = false;
                el("iq141Reload").disabled = false;
                el("iq141Reload").textContent = "Refresh";
            }
        }

        el("iq141Search").oninput = renderPremium;
        el("iq141Unit").onchange = renderPremium;

        el("iq141HistorySearch").oninput = () => {
            limit = 10000;
            renderHistory();
        };

        el("iq141HistoryPeriod").onchange = () => {
            limit = 10000;
            renderHistory();
        };

        el("iq141HistorySort").onchange = () => {
            limit = 10000;
            renderHistory();
        };

        el("iq141More").onclick = () => {
            limit += 20;
            renderHistory();
        };

        el("iq141Reload").onclick = load;

        new MutationObserver(()=>{
            if (!root.classList.contains("iv8-workspace-hidden")
                && !loaded && !busy) load();
        }).observe(root,{
            attributes:true,
            attributeFilter:["class"]
        });

        window.IPOVerdictWorkspace?.refresh();

        if (!root.classList.contains("iv8-workspace-hidden")) {
            load();
        }
    }

    if (document.readyState==="loading") {
        document.addEventListener("DOMContentLoaded",start);
    } else start();

})();
