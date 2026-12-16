
(function () {
    "use strict";

    function update() {

        const brand = document.getElementById("brandHome");
        const header = brand?.closest("header");

        if (!header) return;

        header.classList.add("iv469-header");

        brand.querySelectorAll("*").forEach(el => {

            if (el.children.length) return;

            const text = el.textContent.trim()
                .replace(/\s+/g," ");

            if (text === "IV")
                el.classList.add("iv469-logo");

            if (text === "IPO Quant")
                el.classList.add("iv469-title");

            if (/^IPO intelligence dashboard$/i.test(text))
                el.classList.add("iv469-subtitle");
        });

        header.querySelectorAll("button").forEach(button => {

            const text = button.textContent.trim();

            if (/^search$/i.test(text)) {
                button.classList.add(
                    "iv469-tool","iv469-search"
                );
                button.setAttribute("aria-label","Search");
                button.title = "Search";
            }

            if (/^activity(?:\s*\d+)?$/i.test(text)) {
                button.classList.add(
                    "iv469-tool","iv469-activity"
                );
                button.setAttribute("aria-label",text);
                button.title = text;
            }
        });

        header.querySelectorAll("span,small").forEach(el => {

            if (el.children.length) return;

            if (/^live data$/i.test(
                el.textContent.trim().replace(/\s+/g," ")
            )) {
                el.classList.add("iv469-live");
            }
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

        new MutationObserver(records => {
            const scope = "header";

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
        document.addEventListener("DOMContentLoaded",start);
    } else {
        start();
    }
})();
