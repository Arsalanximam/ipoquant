
(function () {
    "use strict";

    let pending = false;
    let filtersOpen = false;

    function update() {

        const table = document.getElementById(
            "currentGmpTableView"
        );

        const card = table?.closest(".card");

        if (card) {
            card.classList.add("iv4610-market-card");
        }

        document.querySelectorAll(
            ".dashboard div, .dashboard p, " +
            ".dashboard small, .dashboard span"
        ).forEach(el => {

            if (el.children.length) return;

            const text = el.textContent.trim();

            if (/^(Based on IPOs currently Available|Latest tracked snapshots)$/i.test(text)) {
                el.classList.add("iv4610-description");
            }
        });

        const toolbar = document.getElementById(
            "iv7MarketToolbar"
        );

        if (!toolbar) return;

        toolbar.classList.remove("iv462-collapsed");

        toolbar.classList.toggle(
            "iv4610-hidden", !filtersOpen
        );

        let button = document.getElementById(
            "iv4610FilterButton"
        );

        if (!button) {

            button = document.createElement("button");
            button.id = "iv4610FilterButton";
            button.type = "button";

            button.setAttribute(
                "aria-controls", "iv7MarketToolbar"
            );

            toolbar.before(button);

            button.onclick = () => {
                filtersOpen = !filtersOpen;
                update();
            };
        }

        const label = filtersOpen
            ? "Hide filters"
            : "Filters +";

        if (button.textContent !== label) {
            button.textContent = label;
        }

        button.setAttribute(
            "aria-expanded", String(filtersOpen)
        );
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

        new MutationObserver(records => {
            const scope = ".dashboard,#iv7MarketToolbar,#currentGmpTableView";

            const touchesScope = node => {
                if (!node || node.nodeType !== 1)
                    return false;

                return Boolean(
                    node.matches(scope) ||
                    node.querySelector(scope)
                );
            };

            const relevant = records.some(record => {
                const target = record.target;

                if (
                    target.nodeType === 1 &&
                    target.closest(scope)
                ) return true;

                return Array.from(record.addedNodes)
                    .concat(Array.from(record.removedNodes))
                    .some(touchesScope);
            });

            if (relevant) schedule();
        }).observe(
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
