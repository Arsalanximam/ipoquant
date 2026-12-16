
(function () {

    "use strict";

    function createResearchNavigation() {

        const valuation = document.querySelector(
            ".iv-valuation-panel"
        );

        if (!valuation) return;

        const parent = valuation.parentElement;

        if (!parent) return;

        const headings = Array.from(
            parent.querySelectorAll("h2, h3")
        );

        const targets = [
            ["Financials", /annual financial|financial performance/i],
            ["Valuation", /valuation intelligence/i],
            ["AI Research", /ai research/i],
            ["Research", /research narrative|research summary/i],
            ["Company", /company intelligence/i],
            ["Documents", /document research|rhp research/i],
            ["Risks", /risk intelligence|market anomalies/i],
            ["News", /news intelligence/i],
            ["Subscription", /subscription intelligence/i],
            ["GMP", /momentum intelligence|gmp momentum/i],
            ["Data Quality", /data intelligence/i]
        ];

        const available = targets.map(([label, pattern]) => {

            const heading = headings.find(
                item => pattern.test(item.textContent)
            );

            return heading ? {label, heading} : null;

        }).filter(Boolean);

        if (!available.length) return;

        const signature = available.map(
            item => item.label
        ).join("|");

        const existing = parent.querySelector(
            ".iv-research-navigation"
        );

        if (existing && existing.dataset.signature === signature) {
            return;
        }

        if (existing) existing.remove();

        const nav = document.createElement("nav");

        nav.className = "iv-research-navigation";
        nav.dataset.signature = signature;
        nav.setAttribute("aria-label", "Company research sections");

        available.forEach(({label, heading}) => {

            const button = document.createElement("button");

            button.type = "button";
            button.textContent = label;

            button.addEventListener("click", () => {

                heading.scrollIntoView({
                    behavior: window.matchMedia(
                        "(prefers-reduced-motion: reduce)"
                    ).matches ? "auto" : "smooth",
                    block: "start"
                });

                nav.querySelectorAll("button").forEach(
                    item => item.classList.remove("iv-nav-active")
                );

                button.classList.add("iv-nav-active");

            });

            nav.appendChild(button);

        });

        parent.insertBefore(nav, parent.firstChild);

    }


    function createReliabilityPanel() {

        const historical = document.getElementById(
            "historicalIntelligence"
        );

        if (!historical) return;

        if (document.getElementById("ivReliability")) return;

        const panel = document.createElement("section");

        panel.id = "ivReliability";
        panel.className = "hist-panel";

        panel.innerHTML = `
            <div class="hist-header">

                <div>
                    <h2>Historical Data Reliability</h2>
                    <p class="hist-muted">
                        Database coverage, verification and import status
                    </p>
                </div>

                <button type="button" id="ivReliabilityLoad">
                    View Data Status
                </button>

            </div>

            <div id="ivReliabilityOutput" aria-live="polite">
                <p class="hist-muted">
                    Load the latest historical database status.
                </p>
            </div>
        `;

        historical.insertAdjacentElement("afterend", panel);

        panel.querySelector("#ivReliabilityLoad")
            .addEventListener("click", loadReliability);

    }


    async function loadReliability() {

        const button = document.getElementById(
            "ivReliabilityLoad"
        );

        const output = document.getElementById(
            "ivReliabilityOutput"
        );

        button.disabled = true;
        button.textContent = "Loading...";
        output.textContent = "Checking historical database...";

        const safe = value => String(value ?? "Unavailable")
            .replace(/[&<>"']/g, c => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[c]);

        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(), 15000
        );

        try {

            const response = await fetch(
                "/api/historical/update-status",
                {signal: controller.signal}
            );

            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }

            const data = await response.json();

            const total = Number(data.total_records) || 0;

            const candidates = Number(
                data.identifier_candidate_records
            ) || 0;

            const coverage = total
                ? candidates / total * 100
                : 0;

            const cards = [
                ["Historical IPOs", total.toLocaleString()],
                ["Verified Records", data.verified_records],
                ["Unverified Records", data.unverified_records],
                ["Identifier Candidates", candidates],
                ["Identifier Coverage", coverage.toFixed(2) + "%"],
                ["Independent Verification", data.verification_pct + "%"],
                ["Data Sources", data.source_count],
                ["Automatic Refresh",
                    data.automatic_refresh_enabled
                    ? "Enabled" : "Disabled"]
            ];

            const imports = Array.isArray(data.import_history)
                ? data.import_history : [];

            output.innerHTML = `

                <div class="hist-grid">

                    ${cards.map(([label, value]) => `
                        <div class="hist-card">
                            <div class="hist-muted">${safe(label)}</div>
                            <div class="hist-value">${safe(value)}</div>
                        </div>
                    `).join("")}

                </div>

                <div class="hist-section">

                    <h3>Historical Coverage</h3>

                    <p class="hist-muted">
                        ${safe(data.earliest_listing)}
                        to ${safe(data.latest_listing)}
                    </p>

                    <p class="hist-muted">
                        Refresh status:
                        ${safe(String(data.refresh_status)
                            .replace(/_/g, " "))}
                    </p>

                </div>

                <div class="hist-section">

                    <h3>Import History</h3>

                    <div class="hist-table-wrap">

                        <table class="hist-table">

                            <thead>
                                <tr>
                                    <th>Source</th>
                                    <th>Records</th>
                                    <th>Inserted</th>
                                    <th>Rejected</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>

                                ${imports.map(item => `
                                    <tr>
                                        <td>${safe(item.source)}</td>
                                        <td>${safe(item.total_records)}</td>
                                        <td>${safe(item.inserted_records)}</td>
                                        <td>${safe(item.rejected_records)}</td>
                                        <td>${safe(item.status)}</td>
                                    </tr>
                                `).join("") || `
                                    <tr>
                                        <td colspan="5">
                                            No import history available.
                                        </td>
                                    </tr>
                                `}

                            </tbody>

                        </table>

                    </div>

                </div>

                <div class="hist-warning">
                    Identifier candidates are not independently
                    verified listing prices. Historical data may
                    contain inaccuracies. Automatic refresh is
                    unavailable when its source cannot be accessed.
                </div>
            `;

        } catch (error) {

            output.textContent =
                "Database status unavailable. " +
                "Check the backend server and try again.";

        } finally {

            clearTimeout(timeout);
            button.disabled = false;
            button.textContent = "Refresh Status";

        }

    }


    function initialize() {

        /* Legacy navigation disabled for V6 */
        createReliabilityPanel();

        let scheduled = false;

        const observer = new MutationObserver(() => {

            if (scheduled) return;

            scheduled = true;

            requestAnimationFrame(() => {

                scheduled = false;

                /* Legacy navigation disabled for V6 */
                createReliabilityPanel();

            });

        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded", initialize, {once: true}
        );

    } else {

        initialize();

    }

})();
