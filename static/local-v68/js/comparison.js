
(() => {

    const safe = value => String(value ?? "")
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

    const financialMetrics = [
        ["Revenue Growth", "revenue_growth", "%"],
        ["Total Income Growth", "total_income_growth", "%"],
        ["PAT Growth", "pat_growth", "%"],
        ["Revenue CAGR", "revenue_cagr", "%"],
        ["Total Income CAGR", "total_income_cagr", "%"],
        ["PAT CAGR", "pat_cagr", "%"],
        ["EBITDA Margin", "ebitda_margin", "%"],
        ["PAT Margin", "pat_margin", "%"],
        ["ROE", "calculated_roe", "%"],
        ["ROCE", "reported_roce", "%"],
        ["ROIC", "roic", "%"],
        ["Debt-to-Equity", "calculated_debt_equity", "x"],
        ["Historical PEG", "historical_peg", "x"],
        ["Peer P/E Premium", "peer_pe_premium_pct", "%"]
    ];

    const valuationMetrics = [
        ["Pre-issue P/E", "pe_pre_issue", "x"],
        ["Post-issue P/E", "pe_post_issue", "x"],
        ["Peer Median P/E", "peer_median_pe", "x"],
        ["Price-to-Book", "pbv", "x"],
        ["Pre-issue EPS", "eps_pre_issue", ""],
        ["Post-issue EPS", "eps_post_issue", ""]
    ];

    function renderComparison(data, output) {

        const companies = data.companies || [];

        const table = (title, metrics, field) => `
            <div class="hist-section">
                <h3>${safe(title)}</h3>

                <div class="hist-table-wrap">
                    <table class="hist-table iv-comparison-table">

                        <thead>
                            <tr>
                                <th>Metric</th>
                                ${companies.map(c => `
                                    <th>${safe(c.company)}</th>
                                `).join("")}
                            </tr>
                        </thead>

                        <tbody>
                            ${metrics.map(([label, key, suffix]) => `
                                <tr>
                                    <td>${safe(label)}</td>
                                    ${companies.map(c => `
                                        <td>${fmt(
                                            c[field]?.[key],
                                            suffix
                                        )}</td>
                                    `).join("")}
                                </tr>
                            `).join("")}
                        </tbody>

                    </table>
                </div>
            </div>
        `;

        output.innerHTML = `

            <div class="hist-grid">

                ${companies.map(c => `
                    <div class="hist-card">

                        <strong>${safe(c.company)}</strong>

                        <div class="hist-muted">
                            Research module coverage
                        </div>

                        <div class="hist-value">
                            ${fmt(
                                c.research_coverage?.coverage_pct,
                                "%"
                            )}
                        </div>

                        <p class="hist-muted">
                            ${c.available
                                ? "Research available"
                                : "Research unavailable"}
                        </p>

                    </div>
                `).join("")}

            </div>

            
            ${table(
                "Latest Stored Market Data",
                [
                    ["Issue Price (Rs)", "price", ""],
                    ["GMP (Rs)", "gmp_value", ""],
                    ["GMP Percentage", "gmp_pct", "%"],
                    ["Overall Subscription", "subscription_overall", "x"],
                    ["QIB Subscription", "subscription_qib", "x"],
                    ["NII Subscription", "subscription_nii", "x"],
                    ...(companies.some(c=>c.market_data?.subscription_ind!=null)
                        ? [["IND Subscription","subscription_ind","x"]]
                        : []),
                    ["Retail Subscription", "subscription_retail", "x"]
                ],
                "market_data"
            )}

            <div class="hist-grid">
                ${companies.map(c => `
                    <div class="hist-card">
                        <strong>${safe(c.company)}</strong>
                        <p class="hist-muted">
                            Snapshot:
                            ${safe(c.market_data?.fetched_at || "Unavailable")}
                        </p>
                        <p class="hist-muted">
                            GMP source:
                            ${safe(c.market_data?.gmp_source || "Unavailable")}
                        </p>
                        <p class="hist-muted">
                            Subscription source:
                            ${safe(c.market_data?.subscription_source || "Unavailable")}
                        </p>
                        <p class="hist-muted">
                            Source agreement:
                            ${safe(c.market_data?.source_agreement || "Unavailable")}
                        </p>
                    </div>
                `).join("")}
            </div>

${table(
                "Financial Performance",
                financialMetrics,
                "financial_metrics"
            )}

            ${table(
                "Valuation Intelligence",
                valuationMetrics,
                "valuation_metrics"
            )}

            <div class="hist-section">

                <h3>Business Risk and Research Evidence</h3>

                <div class="hist-grid">

                    ${companies.map(c => `
                        <div class="hist-card">

                            <strong>${safe(c.company)}</strong>

                            <p class="hist-muted">
                                Risk categories with evidence:
                                ${fmt(c.risk_summary?.categories_detected)}
                            </p>

                            <p class="hist-muted">
                                Document type:
                                ${safe(
                                    c.document_summary?.document_type
                                    || "Unavailable"
                                )}
                            </p>

                            <p class="hist-muted">
                                Document pages:
                                ${fmt(c.document_summary?.total_pages)}
                            </p>

                            <p class="hist-muted">
                                Recent news articles:
                                ${fmt(c.news_summary?.article_count)}
                            </p>

                            <details>
                                <summary>Financial Observations</summary>

                                ${(c.financial_observations || [])
                                    .map(item => `
                                        <p class="hist-muted">
                                            ${safe(
                                                typeof item === "object"
                                                ? JSON.stringify(item)
                                                : item
                                            )}
                                        </p>
                                    `).join("") ||
                                    "No recorded observations."}

                            </details>

                            <details>
                                <summary>Research Sources</summary>

                                ${Object.entries(c.sources || {})
                                    .map(([key, value]) => `
                                        <p class="hist-muted">
                                            ${safe(key)}: ${safe(value)}
                                        </p>
                                    `).join("") ||
                                    "No sources available."}

                            </details>

                        </div>
                    `).join("")}

                </div>
            </div>

            <details class="hist-section">
                <summary>Comparison Limitations</summary>

                ${(data.limitations || []).map(item => `
                    <p class="hist-muted">${safe(item)}</p>
                `).join("")}

            </details>
        `;
    }


    const confirmedCompanies = new WeakMap();

    function initializeCompanyAutocomplete() {

        const inputs = document.querySelectorAll(
            "#comparisonInputs input"
        );

        inputs.forEach((input, index) => {

            if (input.dataset.autocompleteReady) return;

            input.dataset.autocompleteReady = "true";
            input.autocomplete = "off";

            const list = document.createElement("datalist");

            list.id = "ivCompanySuggestions" + index;

            input.setAttribute("list", list.id);
            input.insertAdjacentElement("afterend", list);

            let timer;
            let controller;
            let sequence = 0;
            let suggestions = new Map();

            input.addEventListener("input", () => {

                clearTimeout(timer);

                if (controller) controller.abort();

                const requestId = ++sequence;
                const query = input.value.trim();

                confirmedCompanies.delete(input);

                if (suggestions.has(query)) {

                    confirmedCompanies.set(
                        input, suggestions.get(query)
                    );

                    return;
                }

                list.replaceChildren();
                suggestions = new Map();

                if (query.length < 2) return;

                timer = setTimeout(async () => {

                    controller = new AbortController();

                    try {

                        const response = await fetch(
                            "/api/search?" +
                            new URLSearchParams({q: query}),
                            {signal: controller.signal}
                        );

                        if (!response.ok) return;

                        const data = await response.json();

                        if (
                            requestId !== sequence ||
                            input.value.trim() !== query
                        ) return;

                        for (const item of (data.ipos || [])) {

                            const option =
                                document.createElement("option");

                            option.value = item.company;

                            option.label =
                                (item.status || "") +
                                " | " +
                                (item.open_date || "Date unavailable");

                            suggestions.set(
                                item.company, item.company
                            );

                            list.appendChild(option);
                        }

                        if (suggestions.has(query)) {

                            confirmedCompanies.set(
                                input, suggestions.get(query)
                            );
                        }

                    } catch (error) {

                        if (error.name !== "AbortError") {

                            console.warn(
                                "Company search unavailable"
                            );
                        }
                    }

                }, 250);
            });
        });
    }

    function initializeComparison() {

        const toggle = document.getElementById("comparisonToggle");
        const body = document.getElementById("comparisonBody");
        const button = document.getElementById("comparisonRun");
        const output = document.getElementById("comparisonOutput");

        if (!toggle || !body || !button || !output) return;

        initializeCompanyAutocomplete();

        toggle.addEventListener("click", () => {

            body.hidden = !body.hidden;

            toggle.textContent = body.hidden
                ? "Compare IPOs"
                : "Collapse";

            toggle.setAttribute(
                "aria-expanded",
                String(!body.hidden)
            );
        });

        button.addEventListener("click", async () => {


            const inputs = [
                ...document.querySelectorAll(
                    "#comparisonInputs input"
                )
            ].filter(input => input.value.trim());

            const unresolved = inputs.find(input =>
                confirmedCompanies.get(input) !==
                input.value.trim()
            );

            if (unresolved) {

                output.textContent =
                    "Select a company from the search suggestions: "
                    + unresolved.value;

                unresolved.focus();

                return;
            }

            const names = [...new Set(
                inputs.map(input =>
                    confirmedCompanies.get(input)
                )
            )];

            if (names.length < 2) {

                output.textContent =
                    "Enter at least two different company names.";

                return;
            }

            button.disabled = true;
            button.textContent = "Collecting Research...";

            output.textContent =
                "Collecting financial, document and news research. "
                + "This may take some time.";

            try {

                const response = await fetch(
                    "/api/research/comparison?" +
                    new URLSearchParams({
                        companies: names.join("|")
                    }),
                    {signal: AbortSignal.timeout(300000)}
                );

                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }

                const data = await response.json();

                if (!data.available) {

                    output.textContent =
                        data.reason || "Comparison research unavailable.";

                    return;
                }

                renderComparison(data, output);

            } catch (error) {

                output.textContent =
                    "Comparison unavailable: " + error.message;

            } finally {

                button.disabled = false;
                button.textContent = "Run Comparison";
            }
        });
    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initializeComparison
        );

    } else {

        initializeComparison();
    }

})();
