
(function () {
    "use strict";

    const required = [
        ["company", /^(company(?: name)?|name|ipo(?: name)?)$/i],
        ["gmp", /^gmp(?:\s*\(%\))?$/i],
        ["rating", /^(gmp rating|rating)$/i],
        ["price", /^(price band|issue price|price)$/i],
        ["period", /^(period|ipo period|ipo dates|date range)$/i]
    ];

    function update() {

        const table = document.querySelector(
            "#currentGmpTableView table"
        );

        if (!table) return;

        const header = table.tHead?.rows[0];

        if (!header) return;

        const cells = Array.from(header.cells);

        const selected = new Map();

        required.forEach(([key,pattern]) => {

            const index = cells.findIndex(cell =>
                pattern.test(
                    cell.textContent
                        .replace(/[\u2191\u2193\u2195\u25B2\u25BC]/g,"")
                        .replace(/\s+/g," ")
                        .trim()
                )
            );

            if (index >= 0) selected.set(index,key);
        });

        if (selected.size !== 5) {

            table.classList.remove("iv463-mobile-table");

            console.warn(
                "V46.3: Required columns not matched",
                cells.map(c => c.textContent.trim())
            );

            return;
        }

        table.classList.add("iv463-mobile-table");

        Array.from(table.rows).forEach(row => {

            if (row.cells.length !== cells.length) return;

            Array.from(row.cells).forEach((cell,index) => {

                cell.classList.toggle(
                    "iv463-extra",
                    !selected.has(index)
                );

                if (selected.has(index)) {
                    cell.dataset.iv463Column =
                        selected.get(index);
                } else {
                    delete cell.dataset.iv463Column;
                }
            });
        });

        table.querySelectorAll("colgroup").forEach(group => {
            group.classList.add("iv463-colgroup");
        });
    }

    let pending = false;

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
            {childList:true,subtree:true}
        );
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded",start);
    } else {
        start();
    }
})();
