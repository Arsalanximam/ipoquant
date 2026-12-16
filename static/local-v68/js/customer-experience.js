
(function () {
    "use strict";

    const labels = {
        "Demand": "Subscription",
        "Research": "Business & Risks",
        "Data Quality": "Sources"
    };

    function improve() {
        const root = document.getElementById("resultBox");

        if (!root) return;

        const nav = root.querySelector(".iv7-navigation");

        if (!nav) return;

        nav.setAttribute("aria-label", "Company information");

        nav.querySelectorAll("button").forEach(button => {
            const original = button.textContent.trim();

            if (labels[original]) {
                button.textContent = labels[original];
            }
        });
    }

    let pending = false;

    function schedule() {
        if (pending) return;
        pending = true;

        requestAnimationFrame(() => {
            pending = false;
            improve();
        });
    }

    function start() {
        improve();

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
