
(function () {
    "use strict";

    function normalize(value) {
        return String(value || "")
            .replace(/\s+/g, " ")
            .trim()
            .toLowerCase();
    }

    function cleanup() {

        const root = document.getElementById("resultBox");

        if (!root) return;

        // Remove repeated headings inside expandable panels.

        root.querySelectorAll(".iv43-research").forEach(panel => {

            const summary = panel.querySelector("summary > span");
            const content = panel.querySelector(".iv43-content");

            if (!summary || !content) return;

            const heading = content.querySelector("h2,h3,h4");

            if (
                heading &&
                normalize(heading.textContent) ===
                normalize(summary.textContent)
            ) {
                heading.classList.add("iv45-duplicate-heading");
            }
        });

        // Hide genuinely empty paragraphs only.

        root.querySelectorAll("p").forEach(p => {

            const empty = !normalize(p.textContent) &&
                !p.querySelector("img,svg,canvas,input,button,a") &&
                p.children.length === 0;

            p.classList.toggle("iv45-empty", empty);
        });

        // Make existing tables horizontally scrollable.

        root.querySelectorAll("table").forEach(table => {

            const parent = table.parentElement;

            if (!parent || parent === root) return;

            if (
                parent.children.length === 1 &&
                parent.firstElementChild === table
            ) {
                parent.classList.add("iv45-table-container");
            }
        });

        // Improve accessibility for existing tables.

        root.querySelectorAll("thead th").forEach(th => {
            if (!th.hasAttribute("scope")) {
                th.setAttribute("scope", "col");
            }
        });
    }

    let pending = false;

    function schedule() {

        if (pending) return;

        pending = true;

        requestAnimationFrame(() => {
            pending = false;
            cleanup();
        });
    }

    function start() {

        cleanup();

        const root = document.getElementById("resultBox");

        if (root) {
            new MutationObserver(schedule).observe(root, {
                childList: true,
                subtree: true,
                characterData: true
            });
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }

})();
