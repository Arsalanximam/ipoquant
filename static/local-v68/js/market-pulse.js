
(function () {
    "use strict";

    let data = null;
    let direction = "all";
    let query = "";
    let busy = false;

    function esc(value) {
        return String(value ?? "").replace(
            /[&<>"']/g,
            c => ({
                "&":"&amp;", "<":"&lt;",
                ">":"&gt;", '"':"&quot;",
                "'":"&#39;"
            })[c]
        );
    }

    function money(value) {
        return value == null
            ? "--"
            : "\u20B9" + Number(value).toLocaleString("en-IN");
    }

    function change(value) {
        return value == null
            ? "--"
            : (value > 0 ? "+" : "") + Number(value).toFixed(2);
    }

    function sparkline(points) {
        const values = (points || []).map(p =>
            p.value == null ? null : Number(p.value)
        );

        const valid = values.filter(v =>
            v !== null && Number.isFinite(v)
        );

        if (valid.length < 2) return "--";

        const low = Math.min(...valid);
        const high = Math.max(...valid);
        const range = high - low || 1;

        const color = valid.at(-1) > valid[0]
            ? "#45d6a5"
            : valid.at(-1) < valid[0]
            ? "#f87171"
            : "#94a3b8";

        let path = "";
        let connected = false;

        values.forEach((v, i) => {
            if (v === null || !Number.isFinite(v)) {
                connected = false;
                return;
            }

            const x = 4 + i * 132 / Math.max(values.length - 1, 1);
            const y = high === low
                ? 20
                : 35 - (v - low) * 30 / range;

            path += (connected ? " L " : " M ") + x + " " + y;
            connected = true;
        });

        return `<svg viewBox="0 0 140 40"
            width="140" height="40"
            role="img" aria-label="Historical GMP trend">
            <path d="${path}" fill="none"
                stroke="${color}" stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"/>
        </svg>`;
    }

    function mount() {
        if (document.getElementById("iv30MarketPulse")) return;

        const anchor = document.getElementById("leadersBox");
        const target = anchor?.closest(".grid");

        if (!target) return;

        const section = document.createElement("section");

        section.id = "iv30MarketPulse";
        section.className = "card iv30-pulse";
        section.dataset.iv8Workspace = "analytics";

        section.innerHTML = `
            <div class="iv30-head">
                <div>
                    <h2>Market Pulse</h2>
                    <p>Movement across tracked IPOs</p>
                </div>
                <span id="iv30Sync">Waiting for data</span>
            </div>

            <div id="iv30Stats" class="iv30-stats"></div>

            <div class="iv30-toolbar">
                <input id="iv30Search"
                    placeholder="Search company..."
                    aria-label="Search company">
                <select id="iv30Direction"
                    aria-label="GMP movement filter">
                    <option value="all">All movements</option>
                    <option value="increased">Increased</option>
                    <option value="decreased">Decreased</option>
                    <option value="unchanged">Unchanged</option>
                    <option value="insufficient_data">Missing data</option>
                </select>
            </div>

            <div class="iv30-table-wrap">
                <table class="iv30-table">
                    <thead>
                        <tr>
                            <th>Company</th>
                            <th>GMP</th>
                            <th>Change</th>
                            <th>Trend</th>
                            <th>Subscription</th>
                            <th>Observations</th>
                        </tr>
                    </thead>
                    <tbody id="iv30Rows"></tbody>
                </table>
            </div>

            <div class="iv30-activity">
                <h3>Latest Market Activity</h3>
                <div id="iv30Activity"></div>
            </div>

            <p class="iv30-note">
                Changes are relative to the previous stored observation.
                Historical observations are not independently verified.
            </p>
        `;

        target.after(section);

        section.querySelector("#iv30Search")
            .addEventListener("input", e => {
                query = e.target.value.toLowerCase();
                render();
            });

        section.querySelector("#iv30Direction")
            .addEventListener("change", e => {
                direction = e.target.value;
                render();
            });

        window.IPOVerdictWorkspace?.refresh?.();
    }

    function render() {
        if (!data) return;

        const stats = document.getElementById("iv30Stats");
        const rows = document.getElementById("iv30Rows");
        const activity = document.getElementById("iv30Activity");

        if (!stats || !rows || !activity) return;

        const summary = data.summary || {};

        stats.innerHTML = [
            ["increased", "GMP Increased"],
            ["decreased", "GMP Decreased"],
            ["unchanged", "Unchanged"],
            ["insufficient_data", "Missing Data"]
        ].map(([key, label]) => `
            <button class="iv30-stat ${key}
                ${direction === key ? "selected" : ""}"
                data-direction="${key}">
                <span>${label}</span>
                <strong>${summary[key] || 0}</strong>
            </button>
        `).join("");

        stats.querySelectorAll("button").forEach(button => {
            button.onclick = () => {
                direction = direction === button.dataset.direction
                    ? "all"
                    : button.dataset.direction;

                document.getElementById("iv30Direction").value =
                    direction;

                render();
            };
        });

        const filtered = (data.companies || []).filter(row =>
            (direction === "all" || row.direction === direction)
            && String(row.company).toLowerCase().includes(query)
        );

        rows.innerHTML = filtered.map(row => `
            <tr>
                <td>
                    <strong>${esc(row.company)}</strong>
                    <small>${esc(row.status)}</small>
                </td>
                <td>${money(row.gmp)}</td>
                <td class="${esc(row.direction)}">
                    ${change(row.gmp_change)}
                </td>
                <td>${sparkline(row.trend)}</td>
                <td>${row.subscription == null
                    ? "--"
                    : esc(row.subscription) + "x"}</td>
                <td>${esc(row.observations)}</td>
            </tr>
        `).join("") || `
            <tr><td colspan="6">No matching observations.</td></tr>
        `;

        activity.innerHTML = (data.activity || [])
            .slice(0, 10)
            .map(event => `
                <div class="iv30-event">
                    <div>
                        <strong>${esc(event.company)}</strong>
                        <small>${esc(event.type.toUpperCase())}</small>
                    </div>
                    <span>
                        ${esc(event.previous)}
                        &rarr;
                        ${esc(event.current)}
                    </span>
                </div>
            `).join("") || `
                <p>No changes in the latest observations.</p>
            `;
    }

    async function synchronize() {
        if (busy || document.hidden) return;

        mount();

        const root = document.getElementById("iv30MarketPulse");
        if (!root) return;

        busy = true;

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);

        try {
            const response = await fetch("/api/market/pulse", {
                cache: "no-store",
                signal: controller.signal
            });

            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }

            const pulse = await response.json();

            const marketResponse = await window.IPOVerdictSharedMarket.request(controller.signal);

            if (!marketResponse.ok) {
                throw new Error("Market scope unavailable");
            }

            const market = await marketResponse.json();

            if (!Array.isArray(market)) {
                throw new Error("Invalid market response");
            }

            const identity = name => String(name || "")
                .trim().toLowerCase();

            const names = new Set(
                market.map(row => identity(row.company))
            );

            pulse.companies = pulse.companies.filter(row =>
                names.has(identity(row.company))
            );

            pulse.activity = pulse.activity.filter(row =>
                names.has(identity(row.company))
            );

            pulse.summary = {
                increased: 0,
                decreased: 0,
                unchanged: 0,
                insufficient_data: 0
            };

            pulse.companies.forEach(row => {
                pulse.summary[row.direction]++;
            });

            data = pulse;
            render();

            document.getElementById("iv30Sync").textContent =
                "Synced " + new Date().toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit"
                }) + " | " + pulse.companies.length
                    + "/" + market.length + " matched";

        } catch (error) {
            document.getElementById("iv30Sync").textContent =
                data ? "Sync delayed - showing previous data"
                     : "Market Pulse unavailable";
        } finally {
            clearTimeout(timeout);
            busy = false;
        }
    }

    function start() {
        mount();
        synchronize();

        setInterval(synchronize, 60000);

        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) synchronize();
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }

})();
