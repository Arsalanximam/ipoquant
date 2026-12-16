
(function () {
    "use strict";

    const fmt = n => Number(n).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });

    function number(value) {
        const s = value.trim().replace(/,/g,"");
        if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
        const n = Number(s);
        return Number.isFinite(n) ? n : null;
    }

    function enhance(table) {

        if (table.dataset.iv65Ready) return;

        const rows = Array.from(table.rows).map(
            r => Array.from(r.cells).map(c => c.textContent.trim())
        );

        if (rows.length < 3) return;

        const years = rows[0].slice(1);

        if (years.length < 2 ||
            !years.every(y => /^FY\s*20\d{2}$/i.test(y))) return;

        const metrics = rows.slice(1).filter(r =>
            /^(revenue|total income|pat|profit after tax|ebitda|net worth|borrowings|total borrowings|eps)$/i.test(r[0])
        ).map(r => ({
            name:r[0],
            values:years.map((y,i) => ({
                year:y,
                value:number(r[i+1] || "")
            })).filter(p => p.value !== null)
              .sort((a,b) => a.year.localeCompare(b.year))
        })).filter(m => m.values.length >= 2);

        if (!metrics.length) return;

        table.dataset.iv65Ready = "1";

        const root = document.createElement("div");
        root.className = "iv65-chart";

        root.innerHTML = `
            <div class="iv65-head">
                <strong>Financial Trend Explorer</strong>
                <div class="iv65-controls">
                    <select class="iv65-metric"></select>
                    <select class="iv65-mode">
                        <option value="bar">Bar chart</option>
                        <option value="line">Line chart</option>
                    </select>
                </div>
            </div>
            <div class="iv65-summary"></div>
            <div class="iv65-plot"></div>
            <small>Values use the original table's units and reporting basis.</small>
        `;

        table.before(root);

        const select = root.querySelector(".iv65-metric");
        const mode = root.querySelector(".iv65-mode");

        metrics.forEach((m,i) => {
            select.add(new Option(m.name,i));
        });

        function draw() {

            const points = metrics[Number(select.value)].values;

            const latest = points.at(-1);
            const previous = points.at(-2);

            const year = p => Number(p.year.match(/20\d{2}/)[0]);

            const growth = previous.value > 0 &&
                year(latest)-year(previous) === 1
                ? (latest.value/previous.value-1)*100 : null;

            const summary = root.querySelector(".iv65-summary");

            summary.innerHTML = `
                <div>
                    <small>Latest annual value</small>
                    <strong>${fmt(latest.value)}</strong>
                </div>
                <div>
                    <small>Previous annual value</small>
                    <strong>${fmt(previous.value)}</strong>
                </div>
                <div>
                    <small>YoY growth</small>
                    <strong style="color:${
                        growth === null ? "inherit" :
                        growth >= 0 ? "#34d399" : "#f87171"
                    }">
                        ${growth === null ? "N/A" : fmt(growth)+"%"}
                    </strong>
                </div>
            `;

            const w = 720, h = 250;
            const left = 70, right = 30, top = 30, bottom = 45;
            const width = w-left-right;
            const height = h-top-bottom;

            const min = Math.min(0,...points.map(p=>p.value));
            const max = Math.max(0,...points.map(p=>p.value));
            const range = max-min || 1;

            const y = v => top+(max-v)/range*height;
            const step = width/points.length;
            const x = i => left+step*(i+.5);

            const zero = y(0);
            let svg = `<svg viewBox="0 0 ${w} ${h}"
                role="img" aria-label="Annual financial trend">`;

            for (let i=0;i<=4;i++) {

                const v = min+range*i/4;
                const yy = y(v);

                svg += `
                    <line x1="${left}" y1="${yy}"
                        x2="${w-right}" y2="${yy}"
                        stroke="currentColor" opacity=".12"/>
                    <text x="${left-10}" y="${yy+4}"
                        text-anchor="end" fill="currentColor"
                        font-size="11">${fmt(v)}</text>
                `;
            }

            svg += `<line x1="${left}" y1="${zero}"
                x2="${w-right}" y2="${zero}"
                stroke="currentColor" opacity=".4"/>`;

            if (mode.value === "line") {

                svg += `<polyline fill="none"
                    stroke="#d8b66c" stroke-width="3"
                    stroke-linejoin="round"
                    points="${points.map(
                        (p,i)=>`${x(i)},${y(p.value)}`
                    ).join(" ")}"/>`;
            }

            points.forEach((p,i) => {

                const xx = x(i);
                const yy = y(p.value);
                const color = p.value < 0 ? "#f87171" : "#d8b66c";

                if (mode.value === "bar") {

                    const bw = Math.min(65,step*.55);

                    svg += `<rect
                        x="${xx-bw/2}"
                        y="${Math.min(yy,zero)}"
                        width="${bw}"
                        height="${Math.max(1,Math.abs(zero-yy))}"
                        rx="3" fill="${color}">
                        <title>${p.year}: ${fmt(p.value)}</title>
                    </rect>`;

                } else {

                    svg += `<circle cx="${xx}" cy="${yy}"
                        r="5" fill="${color}">
                        <title>${p.year}: ${fmt(p.value)}</title>
                    </circle>`;
                }

                svg += `
                    <text x="${xx}"
                        y="${p.value < 0 ? yy+15 : yy-10}"
                        text-anchor="middle"
                        fill="currentColor" font-size="12">
                        ${fmt(p.value)}
                    </text>
                    <text x="${xx}" y="${h-12}"
                        text-anchor="middle"
                        fill="currentColor" font-size="12">
                        ${p.year}
                    </text>
                `;
            });

            root.querySelector(".iv65-plot").innerHTML = svg+"</svg>";
        }

        select.onchange = draw;
        mode.onchange = draw;

        draw();
    }

    let scheduled = false;

    function scan() {
        if (scheduled) return;
        scheduled = true;

        requestAnimationFrame(() => {
            scheduled = false;

            const result = document.getElementById("resultBox");
            if (!result || !result.classList.contains("show")) return;

            result.querySelectorAll("table").forEach(enhance);
        });
    }

    function start() {
        new MutationObserver(scan).observe(document.body,{
            childList:true,
            subtree:true
        });

        scan();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded",start);
    } else {
        start();
    }
})();
