
(function () {
    "use strict";

    const mobile = matchMedia("(max-width:800px)");
    const originals = new Map();

    let pending = false;

    function move(element, destination) {

        if (!element) return;

        if (!originals.has(element)) {

            const marker = document.createComment(
                "iv4612-original-position"
            );

            element.before(marker);

            originals.set(element, {
                marker,
                parent: element.parentElement
            });
        }

        if (element.parentElement !== destination) {
            destination.append(element);
        }
    }

    function restore() {

        originals.forEach((record, element) => {

            if (record.marker.isConnected) {
                record.marker.replaceWith(element);
            }

            record.parent?.classList.remove(
                "iv4612-empty-controls"
            );
        });

        originals.clear();

        document.querySelectorAll(
            ".iv4612-heading-row"
        ).forEach(row => row.remove());
    }

    function update() {

        if (!mobile.matches) {
            restore();
            return;
        }

        document.querySelectorAll(
            ".dashboard .section-head h2, " +
            ".dashboard .section-head h3"
        ).forEach(el => {

            if (/^IPO Market Overview$/i.test(
                el.textContent.trim()
            )) {
                el.classList.add(
                    "iv4612-overview-title"
                );
            }
        });

        const table = document.getElementById(
            "currentGmpTableView"
        );

        const card = table?.closest(".card");

        if (!card) return;

        const heading = Array.from(
            card.querySelectorAll("h2,h3,h4")
        ).find(el =>
            /^Current IPO GMP$/i.test(
                el.textContent.trim()
            )
        );

        if (!heading) return;

        let row = card.querySelector(
            ".iv4612-heading-row"
        );

        if (!row) {

            row = document.createElement("div");
            row.className = "iv4612-heading-row";

            heading.before(row);
            move(heading,row);

            const tools = document.createElement("div");
            tools.className = "iv4612-tools";

            row.append(tools);
        }

        const tools = row.querySelector(
            ".iv4612-tools"
        );

        const buttons = [
            ["iv4610FilterButton","Filters"],
            ["tableViewBtn","Table view"],
            ["gridViewBtn","Grid view"]
        ];

        buttons.forEach(([id,label]) => {

            const button = document.getElementById(id);

            if (!button) return;

            button.setAttribute("aria-label",label);
            button.title = label;

            move(button,tools);
        });

        originals.forEach(record => {

            const parent = record.parent;

            if (
                parent &&
                parent !== card &&
                !parent.children.length &&
                !parent.textContent.trim()
            ) {
                parent.classList.add(
                    "iv4612-empty-controls"
                );
            }
        });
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

        mobile.addEventListener("change",schedule);

        new MutationObserver(schedule).observe(
            document.body,
            {childList:true,subtree:true}
        );
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",start
        );
    } else {
        start();
    }
})();
