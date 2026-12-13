
(function () {

    "use strict";

    const metrics = {
        revenue: "Revenue",
        total_income: "Total Income",
        pat: "Profit After Tax",
        ebitda: "EBITDA",
        net_worth: "Net Worth",
        borrowings: "Borrowings",
        eps: "EPS"
    };

    const fmt = value => value == null
        ? "N/A"
        : Number(value).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });

    const pct = value => value == null
        ? "N/A" : fmt(value) + "%";

    const esc = value => String(value ?? "").replace(
        /[&<>"']/g,
        c => ({
            "&":"&amp;", "<":"&lt;", ">":"&gt;",
            '"':"&quot;", "'":"&#39;"
        })[c]
    );

    let latest = null;
    let generation = 0;

    function annualRows(data) {

        const candidates = [];
        const visited = new WeakSet();

        function walk(value, depth) {

            if (!value || typeof value !== "object"
                || depth > 5 || visited.has(value)) return;

            visited.add(value);

            if (Array.isArray(value)) {

                const rows = value.filter(row =>
                    row && typeof row === "object"
                    && /^(FY\s*)?20\d{2}$/i.test(
                        String(row.period || row.year || "").trim()
                    )
                    && Object.keys(metrics).some(
                        key => row[key] != null
                    )
                );

                if (rows.length >= 2) {
                    candidates.push(rows);
                }

                return;
            }

            for (const [key, child] of Object.entries(value)) {

                if (/secondary|provider|peer|interim/i.test(key)) {
                    continue;
                }

                walk(child, depth+1);
            }
        }

        walk(data, 0);

        // Do not combine different financial statements.

        return candidates.length === 1
            ? candidates[0] : null;
    }

    function render(data, root) {

        root.innerHTML = `
            <h3>Multi-Year Financial Research</h3>

            <small>
                Reported annual figures.
                Accounting basis and units require verification.
            </small>

            <div class="iv59-table">
                <table>
                    <thead>
                        <tr>
                            <th>Metric</th>
                            <th>Latest</th>
                            <th>CAGR</th>
                            <th>Median YoY</th>
                            <th>Growth Years</th>
                            <th>Decline Years</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${Object.entries(metrics).map(([key,label]) => {

                            const m = data.metrics[key];

                            return `
                                <tr>
                                    <td>${label}</td>
                                    <td>${fmt(m.latest_value)}</td>
                                    <td>${pct(m.cagr_pct)}</td>
                                    <td>${pct(m.median_growth_pct)}</td>
                                    <td>${m.positive_growth_years}</td>
                                    <td>${m.negative_growth_years}</td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>

            <select id="iv59Metric">
                ${Object.entries(metrics).map(([key,label]) =>
                    `<option value="${key}">${label}</option>`
                ).join("")}
            </select>

            <div id="iv59Chart"></div>

            <h3>Profitability and Leverage History</h3>

            <div class="iv59-table">
                <table>
                    <thead>
                        <tr>
                            <th>Year</th>
                            <th>PAT Margin</th>
                            <th>EBITDA Margin</th>
                            <th>Debt / Equity</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.margin_history.map(row => `
                            <tr>
                                <td>FY${row.year}</td>
                                <td>${pct(row.pat_margin_pct)}</td>
                                <td>${pct(row.ebitda_margin_pct)}</td>
                                <td>${fmt(row.debt_equity)}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>

            <small>
                Financial coverage: ${pct(data.coverage_pct)}
                | Annual periods: ${data.annual_periods.length}
                | Duplicate periods excluded:
                ${data.duplicate_periods_excluded.length}
            </small>
        `;

        function chart() {

            const key = root.querySelector("#iv59Metric").value;
            const target = root.querySelector("#iv59Chart");
            const rows = data.metrics[key].observations;

            if (!rows.length) {
                target.textContent = "Data unavailable";
                return;
            }

            const maximum = Math.max(
                1, ...rows.map(row => Math.abs(row.value))
            );

            target.innerHTML = `
                <div class="iv59-bars">
                    ${rows.map(row => `
                        <div class="iv59-bar-item">
                            <strong>${fmt(row.value)}</strong>
                            <div class="iv59-bar-track">
                                <div class="iv59-bar"
                                    style="height:${
                                        Math.abs(row.value)/maximum*100
                                    }%;background:${
                                        row.value < 0
                                            ? "#f87171" : "#d8b66c"
                                    }">
                                </div>
                            </div>
                            <small>FY${row.year}</small>
                        </div>
                    `).join("")}
                </div>
                <small>
                    Bar height represents magnitude;
                    red indicates a negative value.
                </small>
            `;
        }

        root.querySelector("#iv59Metric").onchange = chart;
        chart();
    }

    async function load(rows, token) {

        const response = await fetch(
            "/api/research/annual-financials",
            {
                method: "POST",
                headers: {"Content-Type":"application/json"},
                body: JSON.stringify({rows})
            }
        );

        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }

        const data = await response.json();

        if (token !== generation) return;

        latest = data;
        mount();
    }

    function mount() {

        const result = document.querySelector("#resultBox.show");

        if (!result || !latest) return;

        let root = result.querySelector("#iv59Research");

        if (root) return;

        root = document.createElement("section");
        root.id = "iv59Research";
        root.className = "block iv59-research";

        result.append(root);
        render(latest, root);
    }

    const previousFetch = window.fetch.bind(window);

    window.fetch = async function(input, options) {

        const url = typeof input === "string"
            ? input : input?.url || "";

        const isFinancials =
            /\/api\/ipo\/[^/]+\/financials(?:\?|$)/.test(url);

        const token = isFinancials ? ++generation : generation;

        if (isFinancials) {

            latest = null;
            document.getElementById("iv59Research")?.remove();
        }

        const response = await previousFetch(input, options);

        if (response.ok && isFinancials) {

            response.clone().json().then(data => {

                if (token !== generation) return;

                const rows = annualRows(data);

                if (rows) {
                    return load(rows, token);
                }

            }).catch(error => {
                console.warn("V59 financial research:", error.message);
            });
        }

        return response;
    };

    let scheduled = false;

    new MutationObserver(() => {

        if (scheduled) return;

        scheduled = true;

        requestAnimationFrame(() => {
            scheduled = false;
            mount();
        });

    }).observe(document.body, {
        childList: true,
        subtree: true
    });

})();
