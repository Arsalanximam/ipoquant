
(function () {

    "use strict";

    const escape = value => String(value ?? "").replace(
        /[&<>"']/g,
        c => ({
            "&":"&amp;", "<":"&lt;", ">":"&gt;",
            '"':"&quot;", "'":"&#39;"
        })[c]
    );

    const fmt = value => value == null
        ? "N/A"
        : Number(value).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });

    let events = [];
    let page = 1;
    let busy = false;
    let dailyRequest = 0;

    const size = 15;

    function start() {

        if (document.getElementById("iv58Intelligence")) return;

        const wrap = document.querySelector(".wrap");

        if (!wrap) return;

        const root = document.createElement("section");

        root.id = "iv58Intelligence";
        root.className = "card iv58-panel iv8-workspace-hidden";
        root.dataset.iv8Workspace = "analytics";

        root.innerHTML = `
            <div class="iv58-header">
                <h2>Historical GMP Intelligence</h2>
                <button id="iv58Refresh">Refresh</button>
            </div>

            <div id="iv58Stats" class="iv58-stats"></div>

            <div class="iv58-toolbar">
                <input id="iv58Search"
                    placeholder="Search company">
                <select id="iv58Direction">
                    <option value="">All movements</option>
                    <option value="increase">Increases</option>
                    <option value="decrease">Decreases</option>
                </select>
                <select id="iv58Company">
                    <option value="">Daily company history</option>
                </select>
            </div>

            <div id="iv58Daily"></div>

            <div class="iv58-table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Company</th>
                            <th>Previous</th>
                            <th>Current</th>
                            <th>Change</th>
                            <th>Change %</th>
                            <th>Recorded</th>
                        </tr>
                    </thead>
                    <tbody id="iv58Rows"></tbody>
                </table>
            </div>

            <div class="iv58-pagination">
                <button id="iv58Prev">Previous</button>
                <span id="iv58Page"></span>
                <button id="iv58Next">Next</button>
            </div>

            <small id="iv58Status">
                Recorded observations; not independently verified.
            </small>
        `;

        const footer = wrap.querySelector(".developed-by");

        if (footer && footer.parentElement === wrap) {
            wrap.insertBefore(root, footer);
        } else {
            wrap.append(root);
        }

        const el = id => document.getElementById(id);

        function filtered() {

            const query = el("iv58Search").value
                .trim().toLowerCase();

            const direction = el("iv58Direction").value;

            return events.filter(e =>
                e.company.toLowerCase().includes(query)
                && (!direction || e.direction === direction)
            );
        }

        function render() {

            const rows = filtered();

            const pages = Math.max(
                1, Math.ceil(rows.length / size)
            );

            page = Math.min(page, pages);

            el("iv58Rows").innerHTML = rows
                .slice((page-1)*size, page*size)
                .map(e => `
                    <tr>
                        <td>${escape(e.company)}</td>
                        <td>${fmt(e.previous_gmp)}</td>
                        <td>${fmt(e.current_gmp)}</td>
                        <td class="iv58-${e.direction}">
                            ${e.change > 0 ? "+" : ""}
                            ${fmt(e.change)}
                        </td>
                        <td>${e.change_pct == null
                            ? "N/A"
                            : fmt(e.change_pct)+"%"}</td>
                        <td>${escape(e.recorded_at)}</td>
                    </tr>
                `).join("") || `
                    <tr>
                        <td colspan="6">No matching movements</td>
                    </tr>
                `;

            el("iv58Page").textContent =
                `Page ${page} of ${pages} | ${rows.length} movements`;

            el("iv58Prev").disabled = page <= 1;
            el("iv58Next").disabled = page >= pages;
        }

        async function load() {

            if (busy) return;

            busy = true;

            el("iv58Status").textContent = "Loading observations...";

            try {

                const response = await fetch(
                    "/api/market/gmp-movements?limit=5000"
                );

                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }

                const data = await response.json();

                events = data.events || [];

                el("iv58Stats").innerHTML = `
                    <div><small>Recorded movements</small>
                        <strong>${fmt(data.count)}</strong></div>
                    <div><small>Increases</small>
                        <strong class="iv58-increase">
                            ${fmt(data.increases)}</strong></div>
                    <div><small>Decreases</small>
                        <strong class="iv58-decrease">
                            ${fmt(data.decreases)}</strong></div>
                    <div><small>Companies</small>
                        <strong>${new Set(events.map(
                            e => e.identity
                        )).size}</strong></div>
                `;

                const companies = [...new Set(
                    events.map(e => e.identity)
                )].sort();

                const selected = el("iv58Company").value;

                el("iv58Company").innerHTML =
                    '<option value="">Daily company history</option>'
                    + companies.map(name =>
                        `<option value="${escape(name)}">
                            ${escape(name)}
                        </option>`
                    ).join("");

                if (companies.includes(selected)) {
                    el("iv58Company").value = selected;
                }

                render();

                el("iv58Status").textContent =
                    "Recorded observations; not independently verified. "
                    + "Latest 5,000 movements maximum.";

            } catch (error) {

                el("iv58Status").textContent =
                    "Refresh failed: " + error.message;

            } finally {
                busy = false;
            }
        }

        async function daily() {

            const company = el("iv58Company").value;
            const target = el("iv58Daily");
            const request = ++dailyRequest;

            target.innerHTML = "";

            if (!company) return;

            target.textContent = "Loading daily history...";

            try {

                const response = await fetch(
                    "/api/market/gmp-daily?company="
                    + encodeURIComponent(company)
                    + "&limit=365"
                );

                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }

                const data = await response.json();

                if (request !== dailyRequest) return;

                const rows = data.history || [];

                if (!rows.length) {
                    target.textContent = "No daily history available";
                    return;
                }

                const points = [...rows].reverse();

                const values = points.map(
                    r => Number(r.closing_gmp)
                );

                const low = Math.min(0, ...values);
                const high = Math.max(0, ...values);
                const range = high-low || 1;

                const coords = values.map((v,i) => [
                    35 + i * 730 / Math.max(1,values.length-1),
                    180 - (v-low)*150/range
                ]);

                const line = coords.map(
                    p => p.join(",")
                ).join(" ");

                target.innerHTML = `
                    <h3>${escape(company)} - Daily GMP</h3>

                    <svg viewBox="0 0 800 210"
                        class="iv58-chart">
                        <line x1="35" x2="765"
                            y1="${180-(0-low)*150/range}"
                            y2="${180-(0-low)*150/range}"
                            stroke="currentColor"
                            opacity=".2"/>
                        <polyline points="${line}"
                            fill="none"
                            stroke="#d8b66c"
                            stroke-width="3"/>
                        ${coords.map((p,i) => `
                            <circle cx="${p[0]}" cy="${p[1]}"
                                r="4" fill="#d8b66c">
                                <title>${escape(points[i].day)}
                                    : ${fmt(values[i])}</title>
                            </circle>
                        `).join("")}
                        <text x="35" y="205" fill="currentColor"
                            font-size="12">
                            ${escape(points[0].day)}
                        </text>
                        <text x="765" y="205" fill="currentColor"
                            text-anchor="end" font-size="12">
                            ${escape(points[points.length-1].day)}
                        </text>
                    </svg>

                    <div class="iv58-table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>First GMP</th>
                                    <th>Last GMP</th>
                                    <th>High</th>
                                    <th>Low</th>
                                    <th>Observations</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${rows.map(r => `
                                    <tr>
                                        <td>${escape(r.day)}</td>
                                        <td>${fmt(r.opening_gmp)}</td>
                                        <td>${fmt(r.closing_gmp)}</td>
                                        <td>${fmt(r.high_gmp)}</td>
                                        <td>${fmt(r.low_gmp)}</td>
                                        <td>${fmt(r.observations)}</td>
                                    </tr>
                                `).join("")}
                            </tbody>
                        </table>
                    </div>
                `;

            } catch (error) {

                if (request === dailyRequest) {
                    target.textContent =
                        "Daily history unavailable: " + error.message;
                }
            }
        }

        el("iv58Refresh").onclick = load;

        el("iv58Search").oninput = () => {
            page = 1;
            render();
        };

        el("iv58Direction").onchange = () => {
            page = 1;
            render();
        };

        el("iv58Company").onchange = daily;

        el("iv58Prev").onclick = () => {
            page--;
            render();
        };

        el("iv58Next").onclick = () => {
            page++;
            render();
        };

        window.IPOVerdictWorkspace?.refresh();

        load();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }

})();
