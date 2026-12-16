

// V7 ADVANCED FINANCIAL COMPARISON

(function () {

    function el(tag, text) {
        const node = document.createElement(tag);
        if (text !== undefined) node.textContent = String(text);
        return node;
    }

    function valid(v) {
        return typeof v === "number" && Number.isFinite(v);
    }

    function fmt(v) {
        return valid(v)
            ? v.toLocaleString("en-IN", {
                maximumFractionDigits: 2
            })
            : "Unavailable";
    }

    function start() {

        if (document.getElementById("iv7AdvancedComparison")) return;

        const panel = el("section");
        panel.id = "iv7AdvancedComparison";

        panel.append(
            el("h2", "Advanced Financial Comparison"),
            el("p", "Compare annual financial figures from the same financial year. Units and accounting basis may differ.")
        );

        const controls = el("div");
        controls.className = "iv7-compare-controls";

        const inputs = [];

        for (let i = 0; i < 4; i++) {

            const input = el("input");

            input.placeholder = "Company " + (i + 1);
            input.maxLength = 200;

            inputs.push(input);
            controls.appendChild(input);
        }

        const compare = el("button", "Compare Financials");
        compare.type = "button";

        const year = el("select");
        year.hidden = true;

        controls.append(compare, year);

        const output = el("div");
        output.className = "iv7-compare-output";

        panel.append(controls, output);

        const heading = Array.from(
            document.querySelectorAll("h1,h2,h3,h4")
        ).find(node =>
            node.textContent.trim() ===
            "IPO Comparison Intelligence"
        );

        if (heading) {
            const host = heading.closest("section")
                || heading.parentElement;

            host.insertAdjacentElement("afterend", panel);
        } else {
            const footer = document.querySelector("footer");

            if (footer) footer.before(panel);
            else document.body.appendChild(panel);
        }

        let companies = [];

        const metrics = [
            ["revenue", "Operating Revenue"],
            ["total_income", "Total Income"],
            ["pat", "Profit After Tax"],
            ["ebitda", "EBITDA"],
            ["net_worth", "Net Worth"],
            ["borrowings", "Borrowings"],
            ["eps", "EPS"],
            ["pat_margin", "PAT / Total Income (%)"],
            ["ebitda_margin", "EBITDA / Total Income (%)"],
            ["de_ratio", "Debt / Equity"]
        ];

        function annualRows(rows) {

            const groups = new Map();

            rows.forEach(row => {

                const match = String(row.period || "")
                    .match(/^FY\s*(20\d{2})$/i);

                if (!match) return;

                if (
                    row.period_type &&
                    row.period_type !== "annual"
                ) return;

                const key = match[1];

                if (!groups.has(key)) groups.set(key, []);

                groups.get(key).push(row);
            });

            return new Map(
                [...groups.entries()]
                    .filter(([key,rows]) => rows.length === 1)
                    .map(([key,rows]) => [key,rows[0]])
            );
        }

        async function fetchCompany(company) {

            const controller = new AbortController();

            const timer = setTimeout(
                () => controller.abort(), 60000
            );

            try {

                const response = await fetch(
                    "/api/ipo/" +
                    encodeURIComponent(company) +
                    "/financials",
                    {signal: controller.signal}
                );

                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }

                const data = await response.json();

                const secondary =
                    data.secondary_financial_provider || {};

                let rows = [];
                let source = "Unavailable";

                if (
                    data.available &&
                    Array.isArray(data.financials) &&
                    data.financials.length
                ) {
                    rows = data.financials;
                    source = data.source || "Primary provider";

                } else if (
                    secondary.available &&
                    Array.isArray(secondary.financials)
                ) {
                    rows = secondary.financials;
                    source = "IPOWatch";
                }

                return {
                    company,
                    source,
                    rows: annualRows(rows)
                };

            } catch (error) {

                return {
                    company,
                    source: "Unavailable",
                    rows: new Map(),
                    error: error.message
                };

            } finally {
                clearTimeout(timer);
            }
        }

        function metricValue(row, key) {

            if (!row) return null;

            if (key === "pat_margin" ||
                key === "ebitda_margin") {

                const numerator = key === "pat_margin"
                    ? row.pat : row.ebitda;

                return valid(numerator) &&
                    valid(row.total_income) &&
                    row.total_income > 0
                    ? numerator / row.total_income * 100
                    : null;
            }

            if (key === "de_ratio") {

                return valid(row.borrowings) &&
                    row.borrowings >= 0 &&
                    valid(row.net_worth) &&
                    row.net_worth > 0
                    ? row.borrowings / row.net_worth
                    : null;
            }

            return valid(row[key]) ? row[key] : null;
        }

        function render() {

            output.replaceChildren();

            if (!year.value) {
                output.appendChild(
                    el("p", "Annual financial data unavailable.")
                );
                return;
            }

            const table = el("table");
            const head = el("thead");
            const header = el("tr");

            header.appendChild(el("th", "Financial Metric"));

            companies.forEach(company => {

                const th = el("th", company.company);

                th.appendChild(el("small", company.source));

                header.appendChild(th);
            });

            head.appendChild(header);
            table.appendChild(head);

            const body = el("tbody");

            metrics.forEach(([key,label]) => {

                const tr = el("tr");

                tr.appendChild(el("th", label));

                companies.forEach(company => {

                    const row = company.rows.get(year.value);

                    tr.appendChild(
                        el("td", fmt(metricValue(row,key)))
                    );
                });

                body.appendChild(tr);
            });

            table.appendChild(body);

            output.append(
                el("h3", "Financial Year " + year.value),
                table,
                el("p", "Provider values are not merged. Ratios are provisional. No company ranking or scoring is applied.")
            );

            companies.forEach(company => {

                if (company.error) {
                    output.appendChild(
                        el("p", company.company + ": " + company.error)
                    );
                }
            });

            const ratios = el("div");
            ratios.className = "iv7-compare-charts";

            [
                ["pat_margin", "PAT / Total Income"],
                ["ebitda_margin", "EBITDA / Total Income"]
            ].forEach(([key,label]) => {

                const chart = el("div");

                chart.appendChild(el("h3", label));

                const values = companies.map(company => ({
                    name: company.company,
                    value: metricValue(
                        company.rows.get(year.value), key
                    )
                }));

                const max = Math.max(
                    1,
                    ...values.filter(v => valid(v.value))
                        .map(v => Math.abs(v.value))
                );

                values.forEach(item => {

                    chart.appendChild(
                        el("small", item.name + ": " +
                            (valid(item.value)
                                ? fmt(item.value) + "%"
                                : "Unavailable"))
                    );

                    const track = el("div");
                    track.className = "iv7-compare-track";

                    if (valid(item.value)) {

                        const bar = el("div");
                        const width =
                            Math.abs(item.value) / max * 50;

                        bar.style.width = width + "%";
                        bar.style.left = (
                            item.value < 0 ? 50-width : 50
                        ) + "%";

                        if (item.value < 0) {
                            bar.className = "negative";
                        }

                        track.appendChild(bar);
                    }

                    chart.appendChild(track);
                });

                ratios.appendChild(chart);
            });

            output.appendChild(ratios);
        }

        compare.onclick = async () => {

            const names = [...new Map(
                inputs.map(input => input.value.trim())
                    .filter(Boolean)
                    .map(name => [name.toLowerCase(),name])
            ).values()];

            if (names.length < 2) {
                output.textContent =
                    "Enter at least two different companies.";
                return;
            }

            compare.disabled = true;
            year.hidden = true;

            output.textContent =
                "Loading financial statements...";

            try {

                companies = await Promise.all(
                    names.map(fetchCompany)
                );

                const years = [...new Set(
                    companies.flatMap(
                        company => [...company.rows.keys()]
                    )
                )].sort().reverse();

                year.replaceChildren();

                years.forEach(value => {

                    const option = el("option", "FY" + value);

                    option.value = value;
                    year.appendChild(option);
                });

                const common = years.find(value =>
                    companies.every(c => c.rows.has(value))
                );

                if (common) year.value = common;

                year.hidden = !years.length;

                render();

            } finally {
                compare.disabled = false;
            }
        };

        year.onchange = render;
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }

})();
