
(() => {

    const escape = value => String(value ?? "")
        .replace(/[&<>"']/g, c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[c]);

    const fmt = (value, suffix = "") =>
        value == null || !Number.isFinite(Number(value))
            ? "Unavailable"
            : Number(value).toLocaleString("en-IN", {
                maximumFractionDigits: 2
            }) + suffix;

    const card = (label, value, note = "") => `
        <div class="hist-card">
            <div class="hist-muted">${escape(label)}</div>
            <div class="hist-value">${escape(value)}</div>
            <div class="hist-muted">${escape(note)}</div>
        </div>
    `;

    let requestId = 0;

    async function loadHistorical() {

        const id = ++requestId;

        const output = document.getElementById("histOutput");
        const category = document.getElementById("histCategory").value;
        const year = document.getElementById("histYear").value;

        output.textContent = "Loading historical intelligence...";

        try {

            const params = new URLSearchParams({category});

            if (year) params.set("year", year);

            const response = await fetch(
                "/api/historical/analytics?" + params,
                {signal: AbortSignal.timeout(20000)}
            );

            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }

            const data = await response.json();

            if (id !== requestId) return;

            if (!data.available) {
                output.textContent = "No matching historical records.";
                return;
            }

            renderHistorical(data, output);
            attachStatisticalResearch(output);
            attachBacktesting(output);

        } catch (error) {

            if (id !== requestId) return;

            output.textContent =
                "Historical data unavailable: " + error.message;
        }
    }

    function renderHistorical(data, output) {

        const opening = data.market_summary.opening;
        const closing = data.market_summary.closing;
        const quality = data.data_quality;

        const years = Object.entries(
            data.yearly_statistics || {}
        );

        const maxReturn = Math.max(
            1,
            ...years.flatMap(([year, row]) => [
                Math.abs(row.opening.average_return || 0),
                Math.abs(row.opening.median_return || 0)
            ])
        );

        const bar = (value, color) => {

            if (value == null) return "";

            const width = Math.min(
                100, Math.abs(value) / maxReturn * 100
            );

            return `
                <div class="hist-track">
                    <div class="hist-bar"
                         style="width:${width}%;
                         background:${value < 0 ? "#ef4444" : color}">
                    </div>
                </div>
            `;
        };

        const yearly = years.map(([year, row]) => `
            <div class="hist-chart-row">
                <strong>${escape(year)}</strong>
                <div>
                    ${bar(row.opening.average_return, "#38bdf8")}
                    ${bar(row.opening.median_return, "#818cf8")}
                </div>
                <div>
                    ${fmt(row.opening.average_return, "%")}
                    <br>
                    ${fmt(row.opening.median_return, "%")}
                </div>
            </div>
        `).join("");

        const correlations = Object.entries(
            data.subscription_correlations || {}
        ).map(([name, row]) => `
            <tr>
                <td>${escape(name.toUpperCase())}</td>
                <td>${fmt(row.opening.pearson_correlation)}</td>
                <td>${fmt(row.closing.pearson_correlation)}</td>
                <td>${fmt(row.opening.sample_count)}</td>
            </tr>
        `).join("");

        const sectors = Object.entries(
            data.sector_statistics || {}
        ).sort(
            (a, b) => b[1].ipo_count - a[1].ipo_count
        ).map(([name, row]) => `
            <tr>
                <td>${escape(name)}</td>
                <td>${fmt(row.ipo_count)}</td>
                <td>${fmt(row.opening.average_return, "%")}</td>
                <td>${fmt(row.opening.median_return, "%")}</td>
                <td>${fmt(row.closing.average_return, "%")}</td>
                <td>${fmt(row.opening.positive_pct, "%")}</td>
            </tr>
        `).join("");

        output.innerHTML = `
            <div class="hist-grid">
                ${card("Historical IPOs", fmt(data.total_ipos))}
                ${card("Average opening",
                    fmt(opening.average_return, "%"),
                    "Median: " + fmt(opening.median_return, "%"))}
                ${card("Average closing",
                    fmt(closing.average_return, "%"),
                    "Median: " + fmt(closing.median_return, "%"))}
                ${card("Positive openings",
                    fmt(opening.positive_pct, "%"),
                    fmt(opening.positive_count) + " records")}
                ${card("Negative openings",
                    fmt(opening.negative_pct, "%"))}
                ${card("Opening return dispersion",
                    fmt(opening.standard_deviation, "%"),
                    "Standard deviation")}
            </div>

            <div class="hist-section">
                <h3>Year-wise listing performance</h3>
                <div class="hist-muted">
                    Blue: average | Purple: median | Red: negative
                </div>
                ${yearly}
            </div>

            <div class="hist-section">
                <h3>Historical subscription correlations</h3>
                <div class="hist-table-wrap">
                    <table class="hist-table">
                        <thead>
                            <tr>
                                <th>Category</th>
                                <th>Opening</th>
                                <th>Closing</th>
                                <th>Samples</th>
                            </tr>
                        </thead>
                        <tbody>${correlations}</tbody>
                    </table>
                </div>
                <p class="hist-muted">
                    Pearson correlation measures historical
                    association, not causation or future returns.
                </p>
            </div>

            <div class="hist-section">
                <h3>Sector-wise historical performance</h3>
                <div class="hist-table-wrap">
                    <table class="hist-table">
                        <thead>
                            <tr>
                                <th>Sector</th>
                                <th>IPOs</th>
                                <th>Avg. Open</th>
                                <th>Median Open</th>
                                <th>Avg. Close</th>
                                <th>Positive Open</th>
                            </tr>
                        </thead>
                        <tbody>${sectors}</tbody>
                    </table>
                </div>
            </div>

            <div class="hist-warning">
                Independently verified:
                ${fmt(quality.verified_records)}
                / ${fmt(data.total_ipos)} records.
                Third-party historical data, not a forecast.
                Small samples may be unreliable.
            </div>

            <p class="hist-muted">
                Source: ${escape((data.sources || []).join(", "))}
                | ${escape(data.earliest_listing)}
                to ${escape(data.latest_listing)}
            </p>
        `;
    }


    async function loadStatisticalResearch(output) {

        const category = document.getElementById("histCategory").value;

        output.textContent = "Loading statistical research...";

        try {

            const response = await fetch(
                "/api/historical/statistics?" +
                new URLSearchParams({category}),
                {signal: AbortSignal.timeout(20000)}
            );

            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }

            const data = await response.json();

            if (!data.available) {
                output.textContent = "No historical records.";
                return;
            }

            const opening = data.market_distribution.opening;
            const closing = data.market_distribution.closing;

            const percentiles = Object.entries(
                opening.percentiles || {}
            ).map(([p, value]) => `
                <tr>
                    <td>P${escape(p)}</td>
                    <td>${fmt(value, "%")}</td>
                    <td>${fmt(closing.percentiles?.[p], "%")}</td>
                </tr>
            `).join("");

            const groupTable = groups => {

                const rows = Object.entries(groups || {})
                    .sort((a, b) =>
                        parseFloat(a[0].match(/\d+/)?.[0] || 0) -
                        parseFloat(b[0].match(/\d+/)?.[0] || 0)
                    )
                    .map(([name, group]) => `
                        <tr>
                            <td>${escape(name)}</td>
                            <td>${fmt(group.ipo_count)}</td>
                            <td>${fmt(group.opening.mean, "%")}</td>
                            <td>${fmt(group.opening.median, "%")}</td>
                            <td>${fmt(group.closing.median, "%")}</td>
                            <td>${fmt(group.opening.positive_return_pct, "%")}</td>
                            <td>${escape(group.opening.sample_size_label || "Unavailable")}</td>
                        </tr>
                    `).join("");

                return `
                    <div class="hist-table-wrap">
                        <table class="hist-table">
                            <thead>
                                <tr>
                                    <th>Range</th>
                                    <th>IPOs</th>
                                    <th>Mean Open</th>
                                    <th>Median Open</th>
                                    <th>Median Close</th>
                                    <th>Positive Open</th>
                                    <th>Sample Size</th>
                                </tr>
                            </thead>
                            <tbody>${rows}</tbody>
                        </table>
                    </div>
                `;
            };

            output.innerHTML = `
                <div class="hist-grid">
                    ${card("Historical sample", fmt(data.total_ipos))}
                    ${card("Opening median", fmt(opening.median, "%"))}
                    ${card("Closing median", fmt(closing.median, "%"))}
                    ${card("Opening dispersion",
                        fmt(opening.standard_deviation, "%"))}
                    ${card("Lowest opening", fmt(opening.minimum, "%"))}
                    ${card("Highest opening", fmt(opening.maximum, "%"))}
                </div>

                <div class="hist-section">
                    <h3>Historical Return Percentiles</h3>
                    <div class="hist-table-wrap">
                        <table class="hist-table">
                            <thead>
                                <tr>
                                    <th>Percentile</th>
                                    <th>Opening Return</th>
                                    <th>Closing Return</th>
                                </tr>
                            </thead>
                            <tbody>${percentiles}</tbody>
                        </table>
                    </div>
                </div>

                ${Object.entries({
                    sub_total: "Overall Subscription",
                    sub_qib: "QIB Subscription",
                    sub_nii: "NII Subscription",
                    sub_retail: "Retail Subscription"
                }).map(([key, label]) => `
                    <details class="hist-section">
                        <summary>${escape(label)} Statistics</summary>
                        ${groupTable(data.subscription_distributions[key])}
                    </details>
                `).join("")}

                <div class="hist-section">
                    <h3>Issue Size Statistics</h3>
                    ${groupTable(data.issue_size_distribution)}
                </div>

                <div class="hist-warning">
                    Independently verified records:
                    ${fmt(data.verified_records)} /
                    ${fmt(data.total_ipos)}.
                    These are historical observations, not forecasts.
                </div>

                <details class="hist-section">
                    <summary>Methodology and Limitations</summary>
                    ${(data.limitations || []).map(item => `
                        <p class="hist-muted">${escape(item)}</p>
                    `).join("")}
                </details>
            `;

        } catch (error) {

            output.textContent =
                "Statistical research unavailable: " + error.message;
        }
    }

    function attachStatisticalResearch(output) {

        const section = document.createElement("div");

        section.className = "hist-section";

        section.innerHTML = `
            <div class="hist-header">
                <div>
                    <h2>Statistical Research Intelligence</h2>
                    <p class="hist-muted">
                        Return distributions and historical group analysis.
                        Uses selected category across all years.
                    </p>
                </div>
                <button type="button">Load Statistics</button>
            </div>
            <div class="statistical-output"></div>
        `;

        const button = section.querySelector("button");
        const target = section.querySelector(".statistical-output");

        button.addEventListener("click", async () => {

            button.disabled = true;
            button.textContent = "Loading...";

            try {
                await loadStatisticalResearch(target);
            } finally {
                button.disabled = false;
                button.textContent = "Refresh Statistics";
            }
        });

        output.appendChild(section);
    }



    async function loadBacktesting(output) {

        const category = document.getElementById("histCategory").value;

        output.textContent = "Evaluating historical baseline...";

        try {

            const response = await fetch(
                "/api/historical/backtesting?" +
                new URLSearchParams({category}),
                {signal: AbortSignal.timeout(30000)}
            );

            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }

            const data = await response.json();

            if (!data.opening?.available && !data.closing?.available && !data.gmp_opening?.sample_count) {
                output.textContent = "Insufficient historical records.";
                return;
            }

            const opening = data.opening.overall_metrics;
            const closing = data.closing.overall_metrics;

            const metrics = {
                sample_count: "Evaluated IPOs",
                mae: "Median forecast error (MAE, percentage points)",
                zero_return_mae: "Zero-return benchmark MAE",
                mae_improvement_pp: "MAE reduction vs zero (positive is better)",
                direction_match_pct: "Gain vs no gain match (%)",
                rmse: "Root Mean Squared Error",
                median_absolute_error: "Median Absolute Error",
                mean_error: "Mean Error",
                interval_coverage_pct: "Interval Coverage (%)"
            };

            const comparison = Object.entries(metrics)
                .map(([key, label]) => `
                    <tr>
                        <td>${escape(label)}</td>
                        <td>${fmt(opening[key])}</td>
                        <td>${fmt(closing[key])}</td>
                    </tr>
                `).join("");

            const yearly = Object.entries(
                data.opening.yearly_metrics || {}
            ).sort(
                (a, b) => Number(a[0]) - Number(b[0])
            ).map(([year, row]) => `
                <tr>
                    <td>${escape(year)}</td>
                    <td>${fmt(row.sample_count)}</td>
                    <td>${fmt(row.mae)}</td>
                    <td>${fmt(row.rmse)}</td>
                    <td>${fmt(row.interval_coverage_pct, "%")}</td>
                </tr>
            `).join("");

            output.innerHTML = `
                <div class="hist-grid">
                    ${card("Historical records",
                        fmt(data.total_records))}
                    ${card("Evaluated IPOs",
                        fmt(opening.sample_count))}
                    ${card("Opening MAE",
                        fmt(opening.mae), "Percentage points")}
                    ${card("Closing MAE",
                        fmt(closing.mae), "Percentage points")}
                    ${card("Opening interval coverage",
                        fmt(opening.interval_coverage_pct, "%"))}
                    ${card("Closing interval coverage",
                        fmt(closing.interval_coverage_pct, "%"))}
                </div>

                <div class="hist-section">
                    <h3>Recorded GMP vs listing open</h3>
                    <p>Latest snapshot in the seven calendar days before listing (India time). Matches require issuer, listing date and issue price. Historical snapshots may include carried-forward values.</p>
                    <div class="hist-grid">
                    ${card("Matched issues",fmt(data.gmp_opening?.sample_count))}
                    ${card("GMP error",fmt(data.gmp_opening?.mae),"Mean absolute error in percentage points")}
                    ${card("Zero-return error",fmt(data.gmp_opening?.zero_return_mae),"Same matched issues")}
                    ${card("Gain vs no gain match",fmt(data.gmp_opening?.direction_match_pct,"%"))}
                    </div>
                    <h3>Historical baseline evaluation</h3>
                    <p>Each forecast uses earlier listings in the same category. This tests the historical median, not the Apply/Avoid rating. A zero return counts as no gain.</p>
                    <p>Excluded for missing or invalid dates or returns &middot; Opening ${fmt(data.opening.invalid_records)} &middot; Closing ${fmt(data.closing.invalid_records)}</p>
                    <div class="hist-table-wrap">
                        <table class="hist-table">
                            <thead>
                                <tr>
                                    <th>Metric</th>
                                    <th>Opening</th>
                                    <th>Closing</th>
                                </tr>
                            </thead>
                            <tbody>${comparison}</tbody>
                        </table>
                    </div>
                </div>

                <div class="hist-section">
                    <h3>Year-wise Opening Return Evaluation</h3>
                    <div class="hist-table-wrap">
                        <table class="hist-table">
                            <thead>
                                <tr>
                                    <th>Year</th>
                                    <th>Samples</th>
                                    <th>MAE</th>
                                    <th>RMSE</th>
                                    <th>Coverage</th>
                                </tr>
                            </thead>
                            <tbody>${yearly}</tbody>
                        </table>
                    </div>
                </div>

                <div class="hist-warning">
                    Independently verified records:
                    ${fmt(data.verified_records)} /
                    ${fmt(data.total_records)}.
                    Historical evaluation is not a guarantee
                    of future performance.
                </div>

                <details class="hist-section">
                    <summary>Backtesting Methodology</summary>

                    <p class="hist-muted">
                        ${escape(data.method)}
                    </p>

                    <p class="hist-muted">
                        Minimum training observations:
                        ${fmt(data.minimum_training_samples)}
                    </p>

                    <p class="hist-muted">
                        Nominal interval:
                        ${fmt(data.nominal_interval_pct, "%")}
                    </p>

                    ${(data.limitations || []).map(item => `
                        <p class="hist-muted">${escape(item)}</p>
                    `).join("")}
                </details>
            `;

        } catch (error) {

            output.textContent =
                "Backtesting unavailable: " + error.message;
        }
    }

    function attachBacktesting(output) {

        const section = document.createElement("div");

        section.className = "hist-section";

        section.innerHTML = `
            <div class="hist-header">
                <div>
                    <h2>Historical Backtesting Intelligence</h2>
                    <p class="hist-muted">
                        Chronological baseline evaluation
                        across all years for the selected category.
                    </p>
                </div>
                <button type="button">Run Backtest</button>
            </div>

            <div class="backtesting-output"></div>
        `;

        const button = section.querySelector("button");
        const target = section.querySelector(".backtesting-output");

        button.addEventListener("click", async () => {

            button.disabled = true;
            button.textContent = "Evaluating...";

            try {
                await loadBacktesting(target);
            } finally {
                button.disabled = false;
                button.textContent = "Run Again";
            }
        });

        output.appendChild(section);
    }


    function initialize() {

        const toggle = document.getElementById("histToggle");
        const body = document.getElementById("histBody");
        const year = document.getElementById("histYear");

        if (!toggle || !body || !year) return;

        for (let y = new Date().getFullYear(); y >= 2018; y--) {
            year.add(new Option(String(y), String(y)));
        }

        toggle.addEventListener("click", () => {

            body.hidden = !body.hidden;

            toggle.textContent = body.hidden
                ? "Explore History"
                : "Collapse";

            toggle.setAttribute(
                "aria-expanded", String(!body.hidden)
            );

            if (!body.hidden) loadHistorical();
        });

        document.getElementById("histCategory")
            .addEventListener("change", loadHistorical);

        year.addEventListener("change", loadHistorical);

        document.getElementById("histRefresh")
            .addEventListener("click", loadHistorical);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialize);
    } else {
        initialize();
    }

})();
