
(function () {
    "use strict";

    let defaultApplied = false;
    let pending = false;

    function normalize(text) {
        return String(text || "")
            .replace(/\([^)]*\)/g, "")
            .replace(/[\u2191\u2193\u2195\u25B2\u25BC]/g, "")
            .replace(/[^a-zA-Z ]/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .toLowerCase();
    }

    function identify(text) {

        const name = normalize(text);

        if (/^(name|company|company name|ipo name)$/.test(name))
            return "company";

        if (/^(est gain|gap|gmp|gmp value)$/.test(name))
            return "gmp";

        if (/rating/.test(name))
            return "rating";

        if (/price/.test(name) && !/listing/.test(name))
            return "price";

        if (/period|date range|ipo dates|open close|ipo date/.test(name))
            return "period";

        return null;
    }

    function setDefaultTable() {

        if (defaultApplied) return;

        const button = document.getElementById("tableViewBtn");

        if (!button) return;

        defaultApplied = true;
        button.click();
    }

    function updateTable() {

        const table = document.querySelector(
            "#currentGmpTableView table"
        );

        const header = table?.tHead?.rows[0];

        if (!header) return;

        const headings = Array.from(header.cells);

        const fields = headings.map(cell =>
            identify(cell.textContent)
        );

        const required = [
            "company", "gmp", "rating", "price", "period"
        ];

        const complete = required.every(field =>
            fields.includes(field)
        );

        table.classList.toggle("iv468-ready", complete);

        if (!complete) {

            console.warn(
                "Mobile table: missing required columns",
                headings.map(cell => cell.textContent.trim())
            );

            return;
        }

        const used = new Set();

        const selected = fields.map(field => {

            if (!field || used.has(field)) return null;

            used.add(field);

            return field;
        });

        Array.from(table.rows).forEach(row => {

            if (row.cells.length !== headings.length) return;

            Array.from(row.cells).forEach((cell,index) => {

                const field = selected[index];

                cell.classList.toggle("iv468-extra", !field);

                if (field) {
                    cell.dataset.iv468 = field;
                } else {
                    delete cell.dataset.iv468;
                }
            });
        });
    }

    function freshness() {

        const root = document.querySelector(".dashboard");

        if (!root) return;

        const items = Array.from(
            root.querySelectorAll("div,p,span,small")
        ).filter(el =>
            el.children.length === 0 &&
            /^Data is (fresh|stale):/i.test(
                el.textContent.trim()
            ) &&
            /last fetched/i.test(el.textContent)
        );

        const keep = items.find(el =>
            /^Data is stale:/i.test(el.textContent.trim())
        ) || items[items.length-1];

        items.forEach(el => {
            el.classList.toggle(
                "iv468-freshness-hidden",
                el !== keep
            );
        });
    }

    function update() {
        setDefaultTable();
        updateTable();
        freshness();
    }

    function schedule() {

        if (pending) return;

        pending = true;

        requestAnimationFrame(() => {
            pending = false;
            update();
        });
    }

    function start() {

        update();

        new MutationObserver(schedule).observe(
            document.body,
            {
                childList:true,
                subtree:true,
                characterData:true
            }
        );
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded",start);
    } else {
        start();
    }

})();
