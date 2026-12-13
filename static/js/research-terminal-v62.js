
(function () {
    "use strict";

    const fmt = v => v == null ? "N/A" :
        Number(v).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });

    const pct = v => v == null ? "N/A" : fmt(v) + "%";

    const esc = v => String(v ?? "").replace(
        /[&<>"']/g,
        c => ({
            "&":"&amp;", "<":"&lt;", ">":"&gt;",
            '"':"&quot;", "'":"&#39;"
        })[c]
    );

    const labels = {
        price: "Issue Price",
        gmp_value: "Grey Market Premium",
        sub_overall: "Overall Subscription",
        sub_qib: "QIB Subscription",
        sub_nii: "NII Subscription",
        sub_retail: "Retail Subscription"
    };

    function start() {

        if (document.getElementById("iv62Terminal")) return;

        const wrap = document.querySelector(".wrap");

        if (!wrap) return;

        const root = document.createElement("section");

        root.id = "iv62Terminal";
        root.className = "card iv62-terminal iv8-workspace-hidden";
        root.dataset.iv8Workspace = "analytics";

        root.innerHTML = `
            <div class="iv62-heading">
                <div>
                    <small class="iv62-kicker">IPO QUANT / RESEARCH</small>
                    <h2>Market Intelligence</h2>
                </div>
                <button id="iv62Refresh">Refresh data</button>
            </div>

            <div id="iv62Metrics" class="iv62-metrics"></div>

            <div class="iv62-grid">
                <div class="iv62-surface">
                    <h3>Recorded GMP Movements</h3>
                    <div id="iv62Movement"></div>
                </div>

                <div class="iv62-surface">
                    <h3>Historical Estimation Accuracy</h3>
                    <div id="iv62Accuracy"></div>
                </div>

                <div class="iv62-surface">
                    <h3>Financial Data Coverage</h3>
                    <div id="iv62Coverage"></div>
                </div>

                <div class="iv62-surface">
                    <h3>Database Health</h3>
                    <div id="iv62Health"></div>
                </div>
            </div>

            <div class="iv62-surface iv62-history">
                <h3>Historical GMP vs Listing Outcomes</h3>
                <div id="iv62History"></div>
            </div>

            <small id="iv62Status">
                Recorded data is not independently verified.
            </small>
        `;

        const anchor = document.getElementById("iv58Intelligence");

        if (anchor && anchor.parentElement) {
            anchor.before(root);
        } else {
            wrap.append(root);
        }

        const el = id => document.getElementById(id);

        let busy = false;
        let loaded = false;

        async function request(url) {

            const controller = new AbortController();

            const timer = setTimeout(
                () => controller.abort(), 20000
            );

            try {

                const response = await fetch(url, {
                    signal: controller.signal
                });

                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }

                return await response.json();

            } finally {
                clearTimeout(timer);
            }
        }

        function metric(label, value) {
            return `<div class="iv62-metric">
                <small>${label}</small>
                <strong>${value}</strong>
            </div>`;
        }

        async function load() {

            if (busy) return;

            busy = true;
            el("iv62Refresh").disabled = true;
            el("iv62Status").textContent = "Loading research data...";

            try {

                const responses = await Promise.allSettled([
                    request("/api/market/gmp-movements?limit=5000"),
                    request("/api/research/historical-accuracy"),
                    request("/api/research/data-quality")
                ]);

                const [m,a,q] = responses.map(
                    r => r.status === "fulfilled" ? r.value : null
                );

                el("iv62Metrics").innerHTML =
                    metric("Stored Snapshots", fmt(q?.snapshot_count))
                    + metric("GMP Movements", fmt(m?.count))
                    + metric("Historical Records", fmt(a?.total_outcomes))
                    + metric("Matched Outcomes", fmt(a?.matched_records));

                if (m) {

                    const up = m.count
                        ? m.increases/m.count*100 : 0;

                    const down = m.count
                        ? m.decreases/m.count*100 : 0;

                    el("iv62Movement").innerHTML = `
                        <div class="iv62-movement-bar">
                            <div style="width:${up}%;background:#34d399"></div>
                            <div style="width:${down}%;background:#f87171"></div>
                        </div>
                        <div class="iv62-split">
                            <div>
                                <small>Increases</small>
                                <strong class="iv62-green">
                                    ${fmt(m.increases)}
                                </strong>
                                <small>${pct(up)}</small>
                            </div>
                            <div>
                                <small>Decreases</small>
                                <strong class="iv62-red">
                                    ${fmt(m.decreases)}
                                </strong>
                                <small>${pct(down)}</small>
                            </div>
                        </div>
                        <small>Changes between stored observations.</small>
                    `;

                } else {
                    el("iv62Movement").textContent = "Data unavailable";
                }

                el("iv62Accuracy").innerHTML = a ? `
                    <div class="iv62-detail">
                        <span>Mean absolute error</span>
                        <strong>${fmt(a.mean_absolute_error_pp)}
                            ${a.mean_absolute_error_pp == null ? "" : "pp"}
                        </strong>
                    </div>
                    <div class="iv62-detail">
                        <span>Median absolute error</span>
                        <strong>${fmt(a.median_absolute_error_pp)}</strong>
                    </div>
                    <div class="iv62-detail">
                        <span>Direction accuracy</span>
                        <strong>${pct(a.direction_accuracy_pct)}</strong>
                    </div>
                    <div class="iv62-detail">
                        <span>Matched records</span>
                        <strong>${fmt(a.matched_records)}</strong>
                    </div>
                    <small>
                        ${a.matched_records
                            ? "Historical sample only; not a future forecast."
                            : "Insufficient or pending matched history."}
                    </small>
                ` : "Data unavailable";

                el("iv62Coverage").innerHTML = q ?
                    Object.entries(q.field_coverage || {}).map(([key,v]) => `
                        <div class="iv62-coverage">
                            <div>
                                <span>${esc(labels[key] || key)}</span>
                                <strong>${pct(v.coverage_pct)}</strong>
                            </div>
                            <div class="iv62-track">
                                <div style="width:${
                                    Math.max(0,Math.min(100,
                                        Number(v.coverage_pct)||0
                                    ))
                                }%"></div>
                            </div>
                            <small>${fmt(v.available)} available |
                                ${fmt(v.missing)} missing</small>
                        </div>
                    `).join("") : "Data unavailable";

                el("iv62Health").innerHTML = q ? `
                    <div class="iv62-health-icon ${
                        q.database_integrity === "ok"
                        ? "iv62-green" : "iv62-red"
                    }">
                        ${q.database_integrity === "ok"
                            ? "&#10003;" : "!"}
                    </div>
                    <h3>${q.database_integrity === "ok"
                        ? "Database integrity passed"
                        : "Database requires review"}</h3>
                    <div class="iv62-detail">
                        <span>Snapshot records</span>
                        <strong>${fmt(q.snapshot_count)}</strong>
                    </div>
                    <div class="iv62-detail">
                        <span>Independent source verification</span>
                        <strong>Not verified</strong>
                    </div>
                    <small>
                        Database integrity does not establish
                        external data accuracy.
                    </small>
                ` : "Data unavailable";

                const rows = a?.records || [];

                el("iv62History").innerHTML = rows.length ? `
                    <div class="iv62-table-wrap">
                        <table>
                            <thead><tr>
                                <th>Company</th>
                                <th>Listing Date</th>
                                <th>GMP Estimate</th>
                                <th>Actual Return</th>
                                <th>Absolute Error</th>
                            </tr></thead>
                            <tbody>
                                ${rows.slice(0,30).map(r => `
                                    <tr>
                                        <td>${esc(r.company)}</td>
                                        <td>${esc(r.listing_date)}</td>
                                        <td>${pct(r.estimated_return_pct)}</td>
                                        <td>${pct(r.actual_open_return_pct)}</td>
                                        <td>${fmt(r.absolute_error_pp)} pp</td>
                                    </tr>
                                `).join("")}
                            </tbody>
                        </table>
                    </div>
                    <small>Showing up to 30 matched records.</small>
                ` : `
                    <div class="iv62-empty">
                        No matched historical records available yet.
                    </div>
                `;

                const failures = responses.filter(
                    r => r.status === "rejected"
                ).length;

                el("iv62Status").textContent =
                    "Updated " + new Date().toLocaleTimeString()
                    + " | " + failures + " unavailable endpoints"
                    + " | Sources not independently verified";

                loaded = failures === 0;

            } finally {
                busy = false;
                el("iv62Refresh").disabled = false;
            }
        }

        el("iv62Refresh").onclick = load;

        new MutationObserver(() => {
            if (!root.classList.contains("iv8-workspace-hidden")
                && !loaded && !busy) {
                load();
            }
        }).observe(root, {
            attributes:true,
            attributeFilter:["class"]
        });

        window.IPOVerdictWorkspace?.refresh();

        if (!root.classList.contains("iv8-workspace-hidden")) {
            load();
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded",start);
    } else {
        start();
    }

})();
