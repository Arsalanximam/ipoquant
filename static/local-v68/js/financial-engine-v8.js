(function () {
    "use strict";

    if (window.__ipoV8PanelInstalled) return;
    window.__ipoV8PanelInstalled = true;

    let latest = null;
    let generation = 0;

    const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#39;"
    }[c]));

    const fmt = value => {
        if (value === null || value === undefined || value === "") return "—";
        const n = Number(value);
        return Number.isFinite(n)
            ? n.toLocaleString("en-IN", { maximumFractionDigits: 2 })
            : esc(value);
    };

    function rowsFrom(value, output = [], depth = 0) {
        if (depth > 5 || value == null) return output;

        if (Array.isArray(value)) {
            value.forEach(item => rowsFrom(item, output, depth + 1));
            return output;
        }

        if (typeof value !== "object") return output;

        const metric = value.metric || value.metric_name || value.name || value.label;
        const period = value.period || value.fiscal_year || value.year;
        const amount = value.normalized_value ?? value.value ?? value.reported_value;

        if (metric && (amount !== undefined || period)) {
            output.push(value);
            return output;
        }

        Object.values(value).forEach(item => {
            if (item && typeof item === "object") rowsFrom(item, output, depth + 1);
        });

        return output;
    }

    function calculationCards(calculations) {
        if (!calculations || typeof calculations !== "object") return "";

        const items = [];

        function walk(obj, prefix, depth) {
            if (!obj || typeof obj !== "object" || depth > 3) return;

            Object.entries(obj).forEach(([key, value]) => {
                const label = (prefix ? prefix + " / " : "") + key.replace(/_/g, " ");

                if (typeof value === "number" || typeof value === "string") {
                    items.push({ label, value });
                } else if (value && typeof value === "object") {
                    if (value.value !== undefined) {
                        items.push({
                            label,
                            value: value.value,
                            unit: value.unit || value.units || ""
                        });
                    } else {
                        walk(value, label, depth + 1);
                    }
                }
            });
        }

        walk(calculations, "", 0);

        return items.length ? `
            <div class="iv8-section">
                <h4>Supported calculations</h4>
                <div class="iv8-grid">
                    ${items.slice(0, 18).map(item => `
                        <div class="iv8-card">
                            <small>${esc(item.label)}</small>
                            <strong>${fmt(item.value)} ${esc(item.unit || "")}</strong>
                        </div>
                    `).join("")}
                </div>
            </div>
        ` : "";
    }

    function evidenceTable(evidence) {
        const rows = rowsFrom(evidence);
        if (!rows.length) {
            return `<p class="iv8-muted">No normalized evidence rows are available.</p>`;
        }

        const unique = [];
        const seen = new Set();

        rows.forEach(row => {
            const metric = row.metric || row.metric_name || row.name || row.label || "Metric";
            const period = row.period || row.fiscal_year || row.year || "—";
            const value = row.normalized_value ?? row.value ?? row.reported_value ?? "—";
            const unit = row.normalized_unit || row.unit || row.units || "";
            const basis = row.accounting_basis || row.basis || "unconfirmed";
            const key = [metric, period, value, unit, basis].join("|");

            if (!seen.has(key)) {
                seen.add(key);
                unique.push(row);
            }
        });

        return `
            <div class="iv8-table-wrap">
                <table class="iv8-table">
                    <thead>
                        <tr>
                            <th>Metric</th><th>Period</th><th>Value</th>
                            <th>Accounting basis</th><th>Verification</th><th>Source</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${unique.slice(0, 100).map(row => {
                            const metric = row.metric || row.metric_name || row.name || row.label || "Metric";
                            const period = row.period || row.fiscal_year || row.year || "—";
                            const value = row.normalized_value ?? row.value ?? row.reported_value;
                            const unit = row.normalized_unit || row.unit || row.units || "";
                            const basis = row.accounting_basis || row.basis || "unconfirmed";
                            const verified = row.verified === true &&
                                row.independently_verified === true &&
                                !row.requires_review &&
                                basis !== "unconfirmed";

                            const pages = row.source_pages || row.source_page ||
                                row.pages || row.page || "—";
                            const pageText = Array.isArray(pages) ? pages.join(", ") : pages;

                            return `<tr>
                                <td>${esc(metric)}</td>
                                <td>${esc(period)}</td>
                                <td>${fmt(value)} ${esc(unit)}</td>
                                <td><span class="iv8-basis">${esc(basis)}</span></td>
                                <td><span class="iv8-status ${verified ? "confirmed" : "review"}">
                                    ${verified ? "Verified" : "Unconfirmed / review"}
                                </span></td>
                                <td>${esc(pageText)}</td>
                            </tr>`;
                        }).join("")}
                    </tbody>
                </table>
            </div>
        `;
    }

    function render(engine) {
        const available = engine && engine.available !== false;
        const summary = engine?.summary || {};
        const coverage = engine?.coverage || {};
        const control = engine?.score_control || {};
        const warnings = Array.isArray(engine?.warnings) ? engine.warnings : [];

        return `
            <section id="iv8FinancialEngine" class="block iv8-panel">
                <div class="iv8-heading">
                    <div>
                        <span class="iv8-kicker">IPO VERDICT / FINANCIAL ENGINE</span>
                        <h3>Financial Evidence & Analysis</h3>
                        <p>Independent evidence layer · ${esc(engine?.engine_version || "V8")}</p>
                    </div>
                    <span class="iv8-status ${available ? "confirmed" : "review"}">
                        ${available ? "Engine available" : "Limited data"}
                    </span>
                </div>

                <div class="iv8-summary">
                    <div><small>Evidence records</small><strong>${fmt(summary.evidence_count ?? summary.total_evidence ?? "—")}</strong></div>
                    <div><small>Conflicts</small><strong>${fmt(summary.conflict_count ?? "—")}</strong></div>
                    <div><small>Accounting basis</small><strong>${esc(summary.accounting_basis || "Mixed / review")}</strong></div>
                    <div><small>Score eligible</small><strong>No automatic change</strong></div>
                </div>

                ${calculationCards(engine?.calculations)}

                <div class="iv8-section">
                    <h4>Source-backed financial evidence</h4>
                    ${evidenceTable(engine?.evidence)}
                </div>

                ${engine?.conflicts?.length ? `
                    <div class="iv8-section">
                        <h4>Evidence conflicts</h4>
                        <ul>${engine.conflicts.slice(0, 12).map(item =>
                            `<li>${esc(typeof item === "string" ? item :
                                item.metric || item.reason || JSON.stringify(item))}</li>`
                        ).join("")}</ul>
                    </div>
                ` : ""}

                ${warnings.length ? `
                    <div class="iv8-warnings">
                        <strong>Data-quality warnings</strong>
                        <ul>${warnings.map(w => `<li>${esc(typeof w === "string" ? w : JSON.stringify(w))}</li>`).join("")}</ul>
                    </div>
                ` : ""}

                <p class="iv8-footnote">
                    V8 is an additive research layer. It does not modify the legacy IPO verdict,
                    investment score or existing financial analysis. Unconfirmed evidence is
                    displayed for review, not treated as verified.
                </p>
            </section>
        `;
    }

    function mount() {
        const result = document.querySelector("#resultBox.show");
        if (!result || !latest) return;

        let root = result.querySelector("#iv8FinancialEngine");
        if (!root) {
            root = document.createElement("div");
            root.innerHTML = render(latest);
            result.append(root.firstElementChild);
        } else {
            root.outerHTML = render(latest);
        }
    }

    function addStyles() {
        if (document.getElementById("iv8FinancialEngineStyles")) return;

        const style = document.createElement("style");
        style.id = "iv8FinancialEngineStyles";
        style.textContent = `
            .iv8-panel{margin:22px 0;padding:22px;border:1px solid var(--border-color,rgba(148,163,184,.2));border-radius:16px;background:var(--card-bg,rgba(15,23,42,.35));}
            .iv8-heading{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;flex-wrap:wrap}
            .iv8-kicker{font-size:10px;letter-spacing:1.5px;color:#8b9bb4;font-weight:700}
            .iv8-heading h3{margin:7px 0;font-size:21px}
            .iv8-heading p,.iv8-muted{font-size:12px;color:var(--muted,#94a3b8)}
            .iv8-summary,.iv8-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin:18px 0}
            .iv8-summary>div,.iv8-card{padding:13px;border:1px solid rgba(148,163,184,.16);border-radius:11px;background:rgba(148,163,184,.045);min-width:0}
            .iv8-summary small,.iv8-card small{display:block;color:#94a3b8;font-size:11px;text-transform:capitalize}
            .iv8-summary strong,.iv8-card strong{display:block;margin-top:7px;font-size:15px;overflow-wrap:anywhere}
            .iv8-section{margin-top:22px}
            .iv8-section h4{font-size:14px;margin:0 0 12px}
            .iv8-table-wrap{overflow-x:auto}
            .iv8-table{width:100%;border-collapse:collapse;font-size:12px;min-width:720px}
            .iv8-table th,.iv8-table td{padding:10px 9px;text-align:left;border-bottom:1px solid rgba(148,163,184,.13)}
            .iv8-table th{color:#94a3b8;font-weight:600}
            .iv8-basis{font-size:11px;text-transform:capitalize}
            .iv8-status{display:inline-block;padding:5px 8px;border-radius:20px;font-size:10px;font-weight:700;white-space:nowrap}
            .iv8-status.confirmed{background:rgba(16,185,129,.12);color:#34d399}
            .iv8-status.review{background:rgba(245,158,11,.12);color:#fbbf24}
            .iv8-warnings{margin-top:18px;padding:14px;border:1px solid rgba(245,158,11,.22);border-radius:10px;background:rgba(245,158,11,.045);font-size:12px}
            .iv8-warnings ul,.iv8-section ul{padding-left:19px;line-height:1.7}
            .iv8-footnote{margin-top:18px;color:#94a3b8;font-size:11px;line-height:1.6}
            @media(max-width:600px){.iv8-panel{padding:14px}.iv8-heading h3{font-size:18px}}
        `;
        document.head.append(style);
    }

    const originalFetch = window.fetch.bind(window);

    window.fetch = async function(input, options) {
        const url = typeof input === "string" ? input : input?.url || "";
        const isFinancials = /\/api\/ipo\/[^/]+\/financials(?:\?|$)/.test(url);

        if (isFinancials) {
            const token = ++generation;
            latest = null;
            document.getElementById("iv8FinancialEngine")?.remove();

            const response = await originalFetch(input, options);

            if (response.ok) {
                response.clone().json().then(data => {
                    if (token !== generation) return;
                    latest = data?.financial_engine_v8 || null;
                    if (latest) {
                        addStyles();
                        mount();
                    }
                }).catch(error => console.warn("V8 panel:", error.message));
            }

            return response;
        }

        return originalFetch(input, options);
    };

    addStyles();

    new MutationObserver(() => {
        if (latest) mount();
    }).observe(document.body, { childList: true, subtree: true });

})();
