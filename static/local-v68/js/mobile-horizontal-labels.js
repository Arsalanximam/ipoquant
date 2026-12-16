
(function () {
    "use strict";

    const mobile = matchMedia("(max-width:800px)");

    function update() {

        document.querySelectorAll(
            "#currentGmpTableView tbody td:first-child"
        ).forEach(cell => {

            const existing = cell.querySelector(
                ".iv4611-labels"
            );

            if (!mobile.matches) {

                if (existing) {
                    existing.replaceWith(
                        ...existing.childNodes
                    );
                }

                return;
            }

            if (existing) return;

            const elements = Array.from(
                cell.querySelectorAll("span,small,div")
            ).filter(el => !el.children.length);

            const category = elements.find(el =>
                /^(MAINBOARD|SME|INVIT|REIT)$/i.test(
                    el.textContent.trim()
                )
            );

            const status = elements.find(el =>
                /^(UPCOMING|OPEN|CLOSED|LISTED|CLOSING SOON)$/i.test(
                    el.textContent.trim()
                )
            );

            if (!category || !status) return;

            if (category.parentElement !==
                status.parentElement) return;

            const wrapper = document.createElement("div");
            wrapper.className = "iv4611-labels";

            category.before(wrapper);
            wrapper.append(category,status);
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

        mobile.addEventListener("change",schedule);

        new MutationObserver(records => {
            const scope = "#currentGmpTableView";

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
