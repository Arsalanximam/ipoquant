
(function () {
    "use strict";

    let companies = [];
    let selected = "";
    let busy = false;
    let limit = 25;

    function esc(value) {
        return String(value ?? "").replace(
            /[&<>"']/g,
            c => ({
                "&":"&amp;", "<":"&lt;", ">":"&gt;",
                '"':"&quot;", "'":"&#39;"
            })[c]
        );
    }

    function money(value) {
        if (value == null) return "\u2014";

        return (value < 0 ? "-" : "") +
            "\u20B9" +
            Math.abs(value).toLocaleString("en-IN", {
                maximumFractionDigits: 2
            });
    }

    function render() {

        const root = document.getElementById("iv37History");
        if (!root) return;

        const company = companies.find(
            c => c.identity === selected
        );

        const direction = root.querySelector(
            "#iv37Direction"
        ).value;

        const history = (company?.history || []).filter(
            row => direction === "all" ||
                row.trend === direction
        );

        root.querySelector("#iv37CompanyName").textContent =
            company?.company || "Select a company";

        root.querySelector("#iv37Count").textContent =
            history.length + " recorded updates";

        root.querySelector("tbody").innerHTML =
            history.slice(0, limit).map(row => {

                const cls = row.trend === "Increased"
                    ? "iv37-positive"
                    : row.trend === "Decreased"
                    ? "iv37-negative"
                    : "iv37-neutral";

                const trend = row.change == null
                    ? "Initial"
                    : (row.change > 0 ? "+" : "") +
                        money(row.change);

                return `
                    <tr>
                        <td>${esc(row.display_date)}</td>
                        <td>
                            <strong>${money(row.gmp)}</strong>
                            <small>
                                ${row.gmp_pct == null
                                    ? ""
                                    : "(" + row.gmp_pct.toFixed(2)
                                        + "%)"}
                            </small>
                        </td>
                        <td>
                            ${money(row.estimated_listing_price)}
                        </td>
                        <td class="${
                            row.lot_premium > 0
                            ? "iv37-positive"
                            : row.lot_premium < 0
                            ? "iv37-negative"
                            : ""
                        }">
                            ${money(row.lot_premium)}
                        </td>
                        <td>
                            <span class="iv37-trend ${cls}">
                                ${row.trend === "Increased"
                                    ? "&#8593;"
                                    : row.trend === "Decreased"
                                    ? "&#8595;" : ""}
                                ${esc(trend)}
                            </span>
                        </td>
                    </tr>
                `;
            }).join("") ||
            `<tr><td colspan="5">
                No matching GMP history available.
            </td></tr>`;

        root.querySelector("#iv37More").hidden =
            history.length <= limit;
    }

    function populateCompanies() {

        const root = document.getElementById("iv37History");

        const query = root.querySelector("#iv37Search")
            .value.trim().toLowerCase();

        const select = root.querySelector("#iv37Company");

        const matches = companies.filter(c =>
            c.company.toLowerCase().includes(query)
        );

        select.replaceChildren();

        matches.forEach(company => {
            select.add(new Option(
                company.company,
                company.identity
            ));
        });

        if (!matches.some(c => c.identity === selected)) {
            selected = matches[0]?.identity || "";
        }

        select.value = selected;
        render();
    }

    async function load() {

        if (busy || document.hidden) return;

        const root = document.getElementById("iv37History");
        if (!root) return;

        busy = true;

        const controller = new AbortController();
        const timeout = setTimeout(
            () => controller.abort(), 15000
        );

        try {
            const response = await fetch(
                "/api/market/gmp-history", {
                    cache: "no-store",
                    signal: controller.signal
                }
            );

            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }

            const data = await response.json();

            if (!Array.isArray(data.companies)) {
                throw new Error("Invalid response");
            }

            companies = data.companies;

            populateCompanies();

            root.querySelector("#iv37Status").textContent =
                "All recorded history | IST";

        } catch (error) {

            root.querySelector("#iv37Status").textContent =
                "Sync delayed - previous data retained";

        } finally {
            clearTimeout(timeout);
            busy = false;
        }
    }

    function mount() {

        if (document.getElementById("iv37History")) return;

        const old = document.getElementById(
            "iv30MarketPulse"
        );

        if (!old) return;

        const root = document.createElement("section");

        root.id = "iv37History";
        root.className = "card iv37-history";
        root.dataset.iv8Workspace = "analytics";

        root.innerHTML = `
            <div class="iv37-header">
                <h2>Grey Market Premium History</h2>
                <small id="iv37Status">Loading history...</small>
            </div>

            <div class="iv37-controls">
                <input id="iv37Search"
                    placeholder="Search company..."
                    aria-label="Search company">

                <select id="iv37Company"
                    aria-label="Select company"></select>

                <select id="iv37Direction"
                    aria-label="Filter GMP movements">
                    <option value="all">All movements</option>
                    <option value="Increased">Increased</option>
                    <option value="Decreased">Decreased</option>
                    <option value="Initial">Initial</option>
                </select>
            </div>

            <div class="iv37-company-head">
                <h3 id="iv37CompanyName"></h3>
                <small id="iv37Count"></small>
            </div>

            <div class="iv37-table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>GMP Date (IST)</th>
                            <th>GMP</th>
                            <th>Est. Listing Price</th>
                            <th>Lot Premium</th>
                            <th>Trend</th>
                        </tr>
                    </thead>
                    <tbody></tbody>
                </table>
            </div>

            <button id="iv37More" type="button" hidden>
                Show more history
            </button>

            <p class="iv37-note">
                Lot premium = GMP x market lot.
                GMP is unofficial and does not guarantee
                listing returns.
            </p>
        `;

        old.before(root);

        root.querySelector("#iv37Search").oninput = () => {
            limit = 25;
            populateCompanies();
        };

        root.querySelector("#iv37Company").onchange = e => {
            selected = e.target.value;
            limit = 25;
            render();
        };

        root.querySelector("#iv37Direction").onchange = () => {
            limit = 25;
            render();
        };

        root.querySelector("#iv37More").onclick = () => {
            limit += 25;
            render();
        };

        window.IPOVerdictWorkspace?.refresh?.();

        load();

        setInterval(load, 60000);
    }

    function start() {

        mount();

        const observer = new MutationObserver(() => {
            if (document.getElementById("iv37History")) {
                observer.disconnect();
                return;
            }

            mount();
        });

        if (!document.getElementById("iv37History")) {
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }
})();
