
(function () {
    "use strict";

    const NS = "http://www.w3.org/2000/svg";

    function svgElement(name, attrs, text) {
        const element = document.createElementNS(NS, name);
        Object.entries(attrs).forEach(([key, value]) =>
            element.setAttribute(key, value)
        );
        if (text !== undefined) element.textContent = text;
        return element;
    }

    function parseValue(text) {
        const clean = text.trim()
            .replace(/,/g, "")
            .replace(/\u20B9/g, "")
            .replace(/\s*(Cr|Crore)$/i, "");

        if (!/^-?\d+(\.\d+)?$/.test(clean)) return null;

        const value = Number(clean);
        return Number.isFinite(value) ? value : null;
    }

    function readTable(table) {
        const rows = Array.from(table.rows);
        if (rows.length < 3) return null;

        const headers = Array.from(rows[0].cells)
            .map(cell => cell.textContent.trim());

        const periods = headers.slice(1);

        if (periods.length < 2 ||
            !periods.every(p => /^FY\s*20\d{2}$/i.test(p))) {
            return null;
        }

        if (new Set(periods).size !== periods.length) return null;

        const metrics = rows.slice(1).map(row => {
            const cells = Array.from(row.cells);
            return {
                name: cells[0]?.textContent.trim(),
                values: cells.slice(1).map(cell =>
                    parseValue(cell.textContent)
                )
            };
        }).filter(row =>
            row.name &&
            row.values.length === periods.length &&
            row.values.filter(v => v !== null).length >= 2
        );

        return metrics.length ? {periods, metrics} : null;
    }

    function enhance(table, data) {
        if (table.dataset.iv32Enhanced) return;

        table.dataset.iv32Enhanced = "1";

        const lab = document.createElement("section");
        lab.className = "iv32-lab";

        lab.innerHTML = `
            <div class="iv32-head">
                <div>
                    <h3>Financial Performance Lab</h3>
                    <small>Annual figures from the table below</small>
                </div>
                <div class="iv32-controls">
                    <select aria-label="Financial metric"></select>
                    <button type="button" data-mode="bar">Bar</button>
                    <button type="button" data-mode="line">Line</button>
                    <button type="button" data-mode="growth">Growth</button>
                </div>
            </div>
            <div class="iv32-kpis"></div>
            <div class="iv32-chart"></div>
            <small class="iv32-note">
                Uses reported figures without combining providers.
                Units and accounting basis follow the source table.
            </small>
        `;

        const select = lab.querySelector("select");

        data.metrics.forEach((metric, index) =>
            select.add(new Option(metric.name, index))
        );

        let mode = "bar";

        function render() {
            const metric = data.metrics[Number(select.value)];
            if (!metric) return;

            const ordered = data.periods.map((period, i) => ({
                period,
                year: Number(period.match(/20\d{2}/)[0]),
                value: metric.values[i]
            })).sort((a,b) => a.year - b.year);

            const latest = ordered.at(-1);
            const previous = ordered.at(-2);
            const first = ordered[0];

            const yoy =
                latest.value !== null &&
                previous.value !== null &&
                previous.value > 0 &&
                latest.year - previous.year === 1
                ? (latest.value / previous.value - 1) * 100
                : null;

            const years = latest.year - first.year;

            const cagr =
                first.value !== null &&
                latest.value !== null &&
                first.value > 0 &&
                latest.value > 0 &&
                years > 0
                ? (Math.pow(latest.value / first.value,
                    1 / years) - 1) * 100
                : null;

            const format = v => v === null
                ? "N/A"
                : v.toLocaleString("en-IN", {
                    maximumFractionDigits: 2
                });

            const percent = v => v === null
                ? "N/A"
                : v.toFixed(2) + "%";

            const kpis = lab.querySelector(".iv32-kpis");
            kpis.replaceChildren();

            [
                ["Latest annual value", format(latest.value)],
                ["Previous annual value", format(previous.value)],
                ["YoY change", percent(yoy)],
                [years + "-year CAGR", percent(cagr)]
            ].forEach(([label, value]) => {
                const box = document.createElement("div");
                const small = document.createElement("small");
                const strong = document.createElement("strong");

                small.textContent = label;
                strong.textContent = value;
                box.append(small, strong);
                kpis.append(box);
            });

            const points = ordered.map((row, i) => {
                let value = row.value;

                if (mode === "growth") {
                    const prev = ordered[i-1];

                    value = prev &&
                        prev.value !== null &&
                        row.value !== null &&
                        prev.value > 0 &&
                        row.year - prev.year === 1
                        ? (row.value / prev.value - 1) * 100
                        : null;
                }

                return {...row, value};
            });

            const valid = points.map(p => p.value)
                .filter(v => v !== null);

            const chart = lab.querySelector(".iv32-chart");
            chart.replaceChildren();

            if (!valid.length) {
                chart.textContent = "Insufficient comparable data.";
                return;
            }

            const low = Math.min(0, ...valid);
            const high = Math.max(0, ...valid);
            const range = high - low || 1;

            const width = 720;
            const height = 270;
            const left = 85;
            const bottom = 225;
            const plotHeight = 190;
            const plotWidth = 610;

            const y = v =>
                bottom - (v - low) / range * plotHeight;

            const x = i =>
                left + (i + 0.5) * plotWidth / points.length;

            const svg = svgElement("svg", {
                viewBox: `0 0 ${width} ${height}`,
                width: "100%",
                role: "img",
                "aria-label": metric.name + " financial chart"
            });

            for (let i = 0; i <= 4; i++) {
                const value = low + range * i / 4;

                svg.append(svgElement("line", {
                    x1:left, x2:width-25,
                    y1:y(value), y2:y(value),
                    stroke:"#344258",
                    "stroke-dasharray":"4 5"
                }));

                svg.append(svgElement("text", {
                    x:left-10, y:y(value)+4,
                    fill:"#94a3b8",
                    "font-size":11,
                    "text-anchor":"end"
                }, format(value) + (mode === "growth" ? "%" : "")));
            }

            let path = "";
            let connected = false;

            points.forEach((point, i) => {
                const px = x(i);

                svg.append(svgElement("text", {
                    x:px, y:252,
                    fill:"#94a3b8",
                    "font-size":12,
                    "text-anchor":"middle"
                }, point.period));

                if (point.value === null) {
                    connected = false;
                    return;
                }

                const py = y(point.value);
                const color = point.value < 0
                    ? "#f87171" : "#7daaff";

                if (mode === "line") {
                    path += (connected ? " L " : " M ")
                        + px + " " + py;

                    connected = true;

                    svg.append(svgElement("circle", {
                        cx:px, cy:py, r:4, fill:color
                    }));
                } else {
                    const barWidth = Math.min(
                        75, plotWidth / points.length * .55
                    );

                    svg.append(svgElement("rect", {
                        x:px-barWidth/2,
                        y:Math.min(py,y(0)),
                        width:barWidth,
                        height:Math.max(1,Math.abs(py-y(0))),
                        rx:5, fill:color, opacity:.85
                    }));
                }

                svg.append(svgElement("text", {
                    x:px,
                    y:point.value < 0 ? py+15 : py-10,
                    fill:"#e2e8f0",
                    "font-size":12,
                    "text-anchor":"middle"
                }, format(point.value) +
                    (mode === "growth" ? "%" : "")));
            });

            if (mode === "line") {
                svg.prepend(svgElement("path", {
                    d:path, fill:"none",
                    stroke:"#7daaff", "stroke-width":2.5
                }));
            }

            chart.append(svg);

            lab.querySelectorAll("[data-mode]").forEach(btn => {
                btn.classList.toggle(
                    "active", btn.dataset.mode === mode
                );
            });
        }

        select.addEventListener("change", render);

        lab.querySelectorAll("[data-mode]").forEach(btn => {
            btn.onclick = () => {
                mode = btn.dataset.mode;
                render();
            };
        });

        table.before(lab);
        render();
    }

    function scan() {
        const root = document.getElementById("resultBox");
        if (!root) return;

        root.querySelectorAll("table").forEach(table => {
            if (table.dataset.iv32Enhanced) return;

            const data = readTable(table);
            if (data) enhance(table, data);
        });
    }

    let pending = false;

    function schedule() {
        if (pending) return;
        pending = true;

        requestAnimationFrame(() => {
            pending = false;
            scan();
        });
    }

    function start() {
        scan();

        new MutationObserver(schedule).observe(
            document.body,
            {childList:true, subtree:true}
        );
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }
})();
