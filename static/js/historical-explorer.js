

// V7 HISTORICAL PERFORMANCE WORKSPACE

(function () {

    let data = null;
    let filtered = [];
    let page = 1;
    const pageSize = 15;

    function el(tag, text, cls) {

        const node = document.createElement(tag);

        if (text !== undefined) {
            node.textContent = String(text);
        }

        if (cls) node.className = cls;

        return node;
    }

    function number(v) {

        return typeof v === "number" &&
            Number.isFinite(v)
            ? v.toLocaleString("en-IN", {
                maximumFractionDigits: 2
            })
            : "-";
    }

    function pct(v) {
        return Number.isFinite(v)
            ? number(v) + "%"
            : "-";
    }

    function start() {

        if (document.getElementById("iv7HistoricalExplorer")) {
            return;
        }

        const heading = Array.from(
            document.querySelectorAll("h1,h2,h3,h4")
        ).find(node =>
            node.textContent.trim() ===
            "Historical Market Intelligence"
        );

        const root = el("section");

        root.id = "iv7HistoricalExplorer";

        root.appendChild(
            el("h2", "Historical IPO Performance Explorer")
        );

        root.appendChild(
            el(
                "p",
                "Explore historical listing outcomes. " +
                "Records are exchange-level and not independently verified.",
                "iv7-history-note"
            )
        );

        const load = el("button", "Explore historical data");

        load.type = "button";

        root.appendChild(load);

        const workspace = el("div");

        root.appendChild(workspace);

        if (heading) {

            const host = heading.closest("section")
                || heading.parentElement;

            host.insertAdjacentElement("afterend", root);

        } else {

            const footer = document.querySelector("footer");

            if (footer) {
                footer.before(root);
            } else {
                document.body.appendChild(root);
            }
        }

        load.addEventListener("click", async () => {

            load.disabled = true;
            load.textContent = "Loading historical records...";

            try {

                const response = await fetch(
                    "/api/historical/explorer"
                );

                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }

                data = await response.json();

                if (!Array.isArray(data.records)) {
                    throw new Error("Invalid historical response");
                }

                buildWorkspace(workspace);

                load.hidden = true;

            } catch (error) {

                workspace.textContent =
                    "Unable to load historical data: " +
                    error.message;

                load.textContent = "Retry";
                load.disabled = false;
            }
        });
    }

    function buildWorkspace(root) {

        root.replaceChildren();

        const controls = el(
            "div", undefined, "iv7-history-controls"
        );

        function select(options) {

            const node = el("select");

            options.forEach(([value, label]) => {

                const option = el("option", label);

                option.value = value;

                node.appendChild(option);
            });

            return node;
        }

        const year = select([
            ["all", "All years"],
            ...data.available_years.map(y => [y, y])
        ]);

        const category = select([
            ["all", "All categories"],
            ...data.available_categories.map(c => [c, c])
        ]);

        const outcome = select([
            ["all", "All listing outcomes"],
            ["positive", "Positive"],
            ["negative", "Negative"],
            ["flat", "Flat"]
        ]);

        const sort = select([
            ["recent", "Latest listings"],
            ["highest", "Highest historical return"],
            ["lowest", "Lowest historical return"],
            ["name", "Company name"]
        ]);

        const search = el("input");

        search.type = "search";
        search.placeholder = "Search historical companies";

        const download = el("button", "Export CSV");

        download.type = "button";

        controls.append(
            search, year, category,
            outcome, sort, download
        );

        root.appendChild(controls);

        const kpis = el(
            "div", undefined, "iv7-history-kpis"
        );

        const distribution = el("div");

        const chart = el("div");

        const comparison = el("div");

        const tableArea = el(
            "div", undefined, "iv7-history-table"
        );

        const pagination = el(
            "div", undefined, "iv7-history-pagination"
        );

        root.append(
            kpis, distribution, chart,
            comparison, tableArea, pagination
        );

        function stats(rows) {

            const values = rows
                .map(r => r.listing_return_pct)
                .filter(Number.isFinite)
                .sort((a,b) => a-b);

            const n = values.length;
            const mid = Math.floor(n / 2);

            return {
                n,
                average: n
                    ? values.reduce((a,b) => a+b,0) / n
                    : null,
                median: n
                    ? n % 2
                        ? values[mid]
                        : (values[mid-1] + values[mid]) / 2
                    : null,
                positive: values.filter(v => v > 0).length,
                negative: values.filter(v => v < 0).length,
                flat: values.filter(v => v === 0).length
            };
        }

        function renderSummary() {

            const s = stats(filtered);

            kpis.replaceChildren();

            [
                ["Listing Records", number(s.n)],
                ["Average Return", pct(s.average)],
                ["Median Return", pct(s.median)],
                [
                    "Positive Listings",
                    pct(s.n ? s.positive / s.n * 100 : null)
                ]
            ].forEach(([label,value]) => {

                const card = el(
                    "div", undefined, "iv7-history-kpi"
                );

                card.append(
                    el("small", label),
                    el("strong", value)
                );

                kpis.appendChild(card);
            });

            distribution.replaceChildren(
                el("h3", "Listing Return Distribution")
            );

            const bar = el(
                "div", undefined, "iv7-history-distribution"
            );

            [
                [s.positive, "positive"],
                [s.negative, "negative"],
                [s.flat, "flat"]
            ].forEach(([count,cls]) => {

                const segment = el("div", undefined, cls);

                segment.style.width =
                    (s.n ? count / s.n * 100 : 0) + "%";

                segment.title = cls + ": " + count;

                bar.appendChild(segment);
            });

            distribution.append(
                bar,
                el(
                    "small",
                    "Positive: " + s.positive +
                    " | Negative: " + s.negative +
                    " | Flat: " + s.flat
                )
            );
        }

        function renderChart() {

            chart.replaceChildren(
                el("h3", "Annual Listing Performance")
            );

            const groups = new Map();

            filtered.forEach(row => {

                if (!groups.has(row.year)) {
                    groups.set(row.year, []);
                }

                groups.get(row.year).push(row);
            });

            const values = [...groups.entries()]
                .sort((a,b) => a[0].localeCompare(b[0]))
                .map(([year,rows]) => ({
                    year,
                    ...stats(rows)
                }));

            const max = Math.max(
                1,
                ...values.flatMap(v => [
                    Math.abs(v.average || 0),
                    Math.abs(v.median || 0)
                ])
            );

            const graph = el(
                "div", undefined, "iv7-history-annual"
            );

            values.forEach(item => {

                const row = el(
                    "div", undefined, "iv7-history-year"
                );

                row.appendChild(
                    el("strong", item.year)
                );

                const bars = el("div");

                [
                    ["Average", item.average, "average"],
                    ["Median", item.median, "median"]
                ].forEach(([label,value,cls]) => {

                    const line = el(
                        "div", undefined, "iv7-history-barline"
                    );

                    const track = el(
                        "div", undefined, "iv7-history-track"
                    );

                    const bar = el(
                        "div", undefined,
                        cls + (value < 0 ? " negative" : "")
                    );

                    const width = Math.abs(value) / max * 50;

                    bar.style.width = width + "%";

                    bar.style.left = (
                        value < 0 ? 50 - width : 50
                    ) + "%";

                    track.appendChild(bar);

                    line.append(
                        el("small", label),
                        track,
                        el("small", pct(value))
                    );

                    bars.appendChild(line);
                });

                row.appendChild(bars);

                graph.appendChild(row);
            });

            chart.appendChild(graph);
        }

        function renderComparison() {

            comparison.replaceChildren(
                el("h3", "Category Performance")
            );

            const grid = el(
                "div", undefined, "iv7-history-kpis"
            );

            data.available_categories.forEach(category => {

                const s = stats(
                    filtered.filter(
                        row => row.category === category
                    )
                );

                const card = el(
                    "div", undefined, "iv7-history-kpi"
                );

                card.append(
                    el("strong", category),
                    el("small", "Records: " + s.n),
                    el("small", "Average: " + pct(s.average)),
                    el("small", "Median: " + pct(s.median))
                );

                grid.appendChild(card);
            });

            comparison.appendChild(grid);
        }

        function renderTable() {

            tableArea.replaceChildren();
            pagination.replaceChildren();

            const table = el("table");
            const head = el("thead");
            const header = el("tr");

            [
                "Company", "Category", "Listing Date",
                "Exchange", "Issue Price",
                "Listing Open", "Return"
            ].forEach(label => {

                header.appendChild(el("th", label));
            });

            head.appendChild(header);

            table.appendChild(head);

            const body = el("tbody");

            const totalPages = Math.max(
                1, Math.ceil(filtered.length / pageSize)
            );

            page = Math.min(page, totalPages);

            filtered.slice(
                (page-1)*pageSize,
                page*pageSize
            ).forEach(row => {

                const tr = el("tr");

                [
                    row.company,
                    row.category,
                    row.listing_date,
                    row.exchange || "-",
                    number(row.issue_price),
                    number(row.listing_open_price),
                    pct(row.listing_return_pct)
                ].forEach((value,index) => {

                    const td = el("td", value);

                    if (index === 6) {
                        td.className =
                            row.listing_return_pct > 0
                                ? "positive-text"
                                : row.listing_return_pct < 0
                                    ? "negative-text"
                                    : "";
                    }

                    tr.appendChild(td);
                });

                body.appendChild(tr);
            });

            table.appendChild(body);

            tableArea.appendChild(table);

            if (!filtered.length) {
                tableArea.appendChild(
                    el("p", "No matching historical records.")
                );
            }

            const previous = el("button", "Previous");
            const next = el("button", "Next");

            previous.disabled = page <= 1;
            next.disabled = page >= totalPages;

            previous.onclick = () => {
                page--;
                renderTable();
            };

            next.onclick = () => {
                page++;
                renderTable();
            };

            pagination.append(
                previous,
                el(
                    "span",
                    "Page " + page + " of " + totalPages +
                    " | " + filtered.length + " records"
                ),
                next
            );
        }

        function refresh() {

            const q = search.value.trim().toLowerCase();

            filtered = data.records.filter(row => {

                const v = row.listing_return_pct;

                return (
                    year.value === "all" ||
                    row.year === year.value
                ) && (
                    category.value === "all" ||
                    row.category === category.value
                ) && (
                    outcome.value === "all" ||
                    (outcome.value === "positive" && v > 0) ||
                    (outcome.value === "negative" && v < 0) ||
                    (outcome.value === "flat" && v === 0)
                ) && String(row.company || "")
                    .toLowerCase().includes(q);
            });

            filtered.sort((a,b) => {

                if (sort.value === "highest") {
                    return b.listing_return_pct -
                        a.listing_return_pct;
                }

                if (sort.value === "lowest") {
                    return a.listing_return_pct -
                        b.listing_return_pct;
                }

                if (sort.value === "name") {
                    return a.company.localeCompare(b.company);
                }

                return b.listing_date.localeCompare(
                    a.listing_date
                );
            });

            page = 1;

            renderSummary();
            renderChart();
            renderComparison();
            renderTable();
        }

        search.addEventListener("input", refresh);

        [year,category,outcome,sort].forEach(node => {
            node.addEventListener("change", refresh);
        });

        download.onclick = () => {

            const columns = [
                "company", "category", "listing_date",
                "exchange", "issue_price",
                "listing_open_price",
                "listing_return_pct", "verified"
            ];

            function cell(value) {

                if (typeof value === "number") {
                    return String(value);
                }

                let text = String(value ?? "");

                if (/^\s*[=+\-@]/.test(text) ||
                    /^[\t\r\n]/.test(text)) {
                    text = "'" + text;
                }

                return '"' +
                    text.replace(/"/g,'""') + '"';
            }

            const csv = [
                columns.join(","),
                ...filtered.map(row =>
                    columns.map(key =>
                        cell(row[key])
                    ).join(",")
                )
            ].join("\r\n");

            const url = URL.createObjectURL(
                new Blob(
                    [csv],
                    {type:"text/csv;charset=utf-8"}
                )
            );

            const link = el("a");

            link.href = url;
            link.download = "ipo-historical-explorer.csv";

            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(
                () => URL.revokeObjectURL(url), 1000
            );
        };

        refresh();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }

})();
