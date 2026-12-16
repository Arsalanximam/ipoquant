
(function () {
    "use strict";

    const API = "/api";

    function element(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function format(value, suffix = "") {
        if (value === null || value === undefined ||
            typeof value !== "number" ||
            !Number.isFinite(value)) {
            return "Unavailable";
        }

        return value.toLocaleString("en-IN", {
            maximumFractionDigits: 2
        }) + suffix;
    }

    async function request(path) {
        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(), 90000
        );

        try {
            const response = await fetch(API + path, {
                signal: controller.signal
            });

            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }

            return await response.json();

        } finally {
            clearTimeout(timeout);
        }
    }

    function section(title, subtitle) {
        const panel = element("section", "iv6-panel");

        panel.append(
            element("h3", "iv6-title", title),
            element("p", "iv6-subtitle", subtitle)
        );

        return panel;
    }

    function metric(label, value, suffix = "") {
        const card = element("div", "iv6-metric");

        card.append(
            element("div", "iv6-label", label),
            element("div", "iv6-value", format(value, suffix))
        );

        return card;
    }

    function metricGrid(items) {
        const grid = element("div", "iv6-grid");

        items.forEach(item => {
            grid.append(metric(...item));
        });

        return grid;
    }

    function message(text) {
        return element("div", "iv6-message", text);
    }

    function labelName(value) {
        return String(value || "")
            .replace(/_/g, " ")
            .replace(/\b\w/g, char => char.toUpperCase());
    }

    function renderValuation(data) {
        const panel = section(
            "Advanced Valuation Intelligence",
            "Historical financial and valuation metrics"
        );

        panel.append(metricGrid([
            ["Post-Issue P/E", data.pe_post_issue, "x"],
            ["Historical PEG", data.historical_peg],
            ["ROIC", data.roic, "%"],
            ["ROCE", data.roce, "%"],
            ["Price to Book", data.pbv, "x"],
            ["EPS Growth", data.eps_growth, "%"],
            ["Peer Median P/E", data.peer_median_pe, "x"],
            ["Peer Premium", data.peer_premium_pct, "%"]
        ]));

        if (data.framework?.note) {
            panel.append(message(data.framework.note));
        }

        panel.append(message(
            "Historical PEG is not a forward growth forecast."
        ));

        return panel;
    }

    function renderSector(data) {
        const panel = section(
            "Sector-Specific Intelligence",
            "Financial metrics relevant to the reported industry"
        );

        panel.append(metricGrid([
            ["Metric Coverage", data.coverage_pct, "%"],
            ["Available Metrics", data.available_count],
            ["Expected Metrics", data.metric_count]
        ]));

        panel.append(message(
            "Sector: " + (
                data.sector === "general"
                    ? "Unclassified"
                    : labelName(data.sector)
            )
        ));

        const metrics = Object.entries(
            data.available_metrics || {}
        );

        if (metrics.length) {
            panel.append(metricGrid(
                metrics.map(([key, value]) => {

                    const units = {
                        revenue_growth: "%",
                        pat_growth: "%",
                        eps_growth: "%",
                        revenue_cagr: "%",
                        pat_cagr: "%",
                        ebitda_margin: "%",
                        pat_margin: "%",
                        calculated_roe: "%",
                        reported_roce: "%",
                        roic: "%",
                        roe: "%",
                        roce: "%",
                        debt_equity: "x",
                        calculated_debt_equity: "x",
                        interest_coverage: "x",
                        net_debt_to_ebitda: "x",
                        ev_ebitda: "x",
                        pe_post_issue: "x",
                        historical_peg: "x",
                        pbv: "x"
                    };

                    return [
                        labelName(key),
                        value,
                        units[key] || ""
                    ];
                })
            ));
        }

        if (data.missing_metrics?.length) {
            panel.append(message(
                "Unavailable: " +
                data.missing_metrics.map(labelName).join(", ")
            ));
        }

        return panel;
    }

    function renderQuality(data) {
        const panel = section(
            "Financial Evidence Quality",
            "Completeness and source transparency"
        );

        panel.append(metricGrid([
            ["Metric Coverage", data.coverage_pct, "%"],
            ["Available Metrics", data.available_count],
            ["Invalid Metrics", data.invalid_metrics?.length]
        ]));

        panel.append(message(
            "Source: " + (data.source || "Unavailable")
        ));

        panel.append(message(
            "Verification: Not independently verified"
        ));

        if (data.missing_metrics?.length) {
            panel.append(message(
                "Missing: " +
                data.missing_metrics.map(labelName).join(", ")
            ));
        }

        panel.append(message(
            "Data completeness does not establish accuracy."
        ));

        return panel;
    }

    function safeOfficialURL(value) {
        try {
            const url = new URL(value);

            const domains = [
                "nseindia.com",
                "bseindia.com",
                "sebi.gov.in"
            ];

            const approved = domains.some(domain =>
                url.hostname === domain ||
                url.hostname.endsWith("." + domain)
            );

            return url.protocol === "https:" &&
                !url.username &&
                !url.password &&
                (!url.port || url.port === "443") &&
                approved ? url.href : null;

        } catch {
            return null;
        }
    }

    function renderDocuments(data) {
        const panel = section(
            "Official IPO Documents",
            "Discovered prospectus and regulatory document candidates"
        );

        const documents = Array.isArray(data.documents)
            ? data.documents : [];

        if (!documents.length) {
            panel.append(message(
                "No official document candidates available."
            ));
        }

        documents.forEach(document => {
            const row = element("div", "iv6-document");

            const info = element("div");

            info.append(
                element("strong", "", String(
                    document.document_type || "Document"
                ).toUpperCase()),
                element("p", "iv6-subtitle",
                    document.authority || "Official source"),
                element("p", "iv6-subtitle",
                    "Company and issue-date verification pending")
            );

            row.append(info);

            const url = [
                document.url,
                document.source_url,
                document.document_url,
                document.pdf_url
            ].map(value => safeOfficialURL(value))
             .find(Boolean);

            if (url) {
                const link = element(
                    "a", "iv6-button", "View document"
                );

                link.href = url;
                link.target = "_blank";
                link.rel = "noopener noreferrer";

                row.append(link);
            } else {
                row.append(element(
                    "p",
                    "iv6-subtitle",
                    "Validated official link unavailable"
                ));
            }

            panel.append(row);
        });

        return panel;
    }

    function renderEvidence(data) {
        const panel = section(
            "Evidence-Based Research",
            "Structured financial evidence, not generated estimates"
        );

        panel.append(metricGrid([
            ["Evidence Coverage", data.coverage_pct, "%"],
            ["Evidence Records", data.evidence_count]
        ]));

        const table = element("table", "iv6-table");
        const header = element("tr");

        ["Metric", "Value", "Source"].forEach(label => {
            header.append(element("th", "", label));
        });

        table.append(header);

        (data.evidence || []).forEach(item => {
            const row = element("tr");

            row.append(
                element("td", "", labelName(item.metric)),
                element("td", "", format(
                    item.value, " " + (item.unit || "")
                )),
                element("td", "", item.source || "Unavailable")
            );

            table.append(row);
        });

        const wrapper = element("div", "iv6-table-wrap");

        wrapper.append(table);
        panel.append(wrapper);

        (data.limitations || []).forEach(text => {
            panel.append(message(text));
        });

        return panel;
    }

    function renderHistorical(data) {
        const panel = section(
            "Historical Data Verification",
            "Database integrity and independent verification coverage"
        );

        panel.append(metricGrid([
            ["Historical Records", data.historical_records],
            ["Recorded Verified", data.recorded_verified_count],
            ["Identifier Evidence", data.identifier_evidence_records],
            ["Verification Coverage", data.recorded_verification_pct, "%"],
            ["Invalid Prices", data.invalid_price_records],
            ["Missing Prices", data.missing_price_records]
        ]));

        panel.append(message(
            "Database integrity: " +
            (data.database_integrity || "Unavailable")
        ));

        panel.append(message(
            "Exchange identifier matching is not listing-price verification."
        ));

        return panel;
    }

    async function loadCompanyResearch(company, container) {
        if (!company || !container) return;

        const token = Symbol();

        container.iv6Token = token;

        container.replaceChildren(
            message("Loading company intelligence...")
        );

        const prefix = "/ipo/" + encodeURIComponent(company);

        const tasks = [
            {
                path: prefix + "/financial-research",
                render(data) {
                    if (!data.available) {
                        return message(
                            "Financial research unavailable."
                        );
                    }

                    const group = element("div", "iv6-stack");

                    group.append(
                        renderValuation(data.advanced_valuation || {}),
                        renderSector(data.sector_analysis || {}),
                        renderQuality(data.evidence_quality || {})
                    );

                    return group;
                }
            },
            {
                path: prefix + "/documents",
                render: renderDocuments
            },
            {
                path: prefix + "/evidence-research",
                render: renderEvidence
            }
        ];

        const slots = tasks.map(() =>
            element("div", "iv6-slot")
        );

        container.replaceChildren(...slots);

        await Promise.allSettled(
            tasks.map(async (task, index) => {
                slots[index].append(message("Loading..."));

                try {
                    const data = await request(task.path);

                    if (container.iv6Token !== token) return;

                    slots[index].replaceChildren(
                        task.render(data)
                    );

                } catch (error) {
                    if (container.iv6Token !== token) return;

                    slots[index].replaceChildren(message(
                        "Module unavailable: " + error.message
                    ));
                }
            })
        );
    }

    function createWorkspace() {
        if (document.getElementById("iv6Workspace")) return;

        const workspace = section(
            "V6 Research Workspace",
            "Advanced company research and historical data intelligence"
        );

        workspace.id = "iv6Workspace";

        const controls = element("div", "iv6-controls");

        const input = element("input", "iv6-input");
        input.placeholder = "Search IPO company";
        input.setAttribute("aria-label", "Search IPO company");
        input.setAttribute("list", "iv6Companies");

        const datalist = element("datalist");
        datalist.id = "iv6Companies";

        const button = element(
            "button", "iv6-button", "Load Research"
        );

        const historical = element(
            "button", "iv6-button", "Historical Verification"
        );

        const output = element("div", "iv6-stack");

        let timer;
        let sequence = 0;

        input.addEventListener("input", () => {
            clearTimeout(timer);

            const query = input.value.trim();
            const current = ++sequence;

            datalist.replaceChildren();

            if (query.length < 2) return;

            timer = setTimeout(async () => {
                try {
                    const data = await request(
                        "/search?q=" + encodeURIComponent(query)
                    );

                    if (current !== sequence) return;

                    (data.ipos || []).forEach(item => {
                        const name = item.company || item.name;

                        if (!name) return;

                        const option = element("option");
                        option.value = name;
                        datalist.append(option);
                    });

                } catch {
                    // Manual company input remains available.
                }
            }, 300);
        });

        button.addEventListener("click", () => {
            loadCompanyResearch(input.value.trim(), output);
        });

        input.addEventListener("keydown", event => {
            if (event.key === "Enter") button.click();
        });

        historical.addEventListener("click", async () => {
            const token = Symbol();

            output.iv6Token = token;

            output.replaceChildren(
                message("Loading historical verification...")
            );

            try {
                const data = await request(
                    "/historical/verification"
                );

                if (output.iv6Token !== token) return;

                output.replaceChildren(
                    renderHistorical(data)
                );

            } catch (error) {
                if (output.iv6Token !== token) return;

                output.replaceChildren(
                    message(error.message)
                );
            }
        });

        controls.append(input, datalist, button, historical);

        workspace.append(controls, output);

        const anchor = document.getElementById(
            "historicalIntelligence"
        );

        if (anchor?.parentNode) {
            anchor.parentNode.insertBefore(workspace, anchor);
        } else {
            document.body.append(workspace);
        }
    }

    window.IPOResearchV6 = {
        loadCompanyResearch,
        renderValuation,
        renderSector,
        renderQuality,
        renderHistorical
    };

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded", createWorkspace
        );
    } else {
        createWorkspace();
    }

})();


// V6 VALIDATED RESEARCH INTEGRATION

(function () {

    const engine = window.IPOResearchV6;

    if (!engine || !engine.loadCompanyResearch) return;

    const original = engine.loadCompanyResearch;

    const requests = new WeakMap();

    engine.loadCompanyResearch = async function(company, container) {

        const token = Symbol();

        requests.set(container, token);

        await original.apply(this, arguments);

        if (requests.get(container) !== token) return;

        if (!container.isConnected) return;

        try {

            const response = await fetch(
                "/api/ipo/" +
                encodeURIComponent(company) +
                "/consolidated-research",
                {signal: AbortSignal.timeout(30000)}
            );

            if (!response.ok) return;

            const data = await response.json();

            if (requests.get(container) !== token) return;

            if (!container.isConnected) return;

            const validated = data.validated_financial_metrics;

            if (!validated || !validated.metrics) return;

            container.querySelector(
                ".iv6-validated-metrics"
            )?.remove();

            const panel = document.createElement("details");

            panel.className = "iv6-panel iv6-validated-metrics";

            const heading = document.createElement("summary");

            heading.textContent =
                "Validated Financial Metrics and Methodology";

            panel.appendChild(heading);

            const labels = {
                average_equity_roe: "Average Equity ROE (%)",
                historical_peg: "Historical PEG",
                roic: "ROIC (%)",
                free_cash_flow: "Free Cash Flow",
                interest_coverage: "Interest Coverage (x)",
                debt_equity: "Debt / Equity (x)",
                pat_growth: "PAT Growth (%)",
                revenue_growth: "Revenue Growth (%)"
            };

            Object.entries(validated.metrics).forEach(
                ([key, value]) => {

                    const row = document.createElement("p");

                    const label = labels[key] ||
                        key.replaceAll("_", " ");

                    const formatted =
                        typeof value === "number" &&
                        Number.isFinite(value)
                            ? value.toFixed(2)
                            : "Unavailable";

                    row.textContent =
                        label + ": " + formatted;

                    panel.appendChild(row);

                }
            );

            const note = document.createElement("p");

            note.textContent =
                "Calculated from available financial inputs. " +
                "Independent source verification is pending.";

            panel.appendChild(note);

            container.appendChild(panel);

        } catch (error) {

            console.warn(
                "Validated research unavailable:",
                error.message
            );

        }
    };

})();
