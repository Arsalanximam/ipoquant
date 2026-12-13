
(function () {

    function compactOverview() {

        const dashboard = document.querySelector(".dashboard");
        const heading = dashboard?.querySelector(".section-head");
        const stats = dashboard?.querySelector(".stats");

        if (!heading || !stats) return;

        let meta = document.getElementById("iv24OverviewMeta");

        if (!meta) {
            meta = document.createElement("div");
            meta.id = "iv24OverviewMeta";
            meta.className = "iv24-overview-meta";
            meta.dataset.iv8Workspace = "market";
            stats.after(meta);
        }

        const description = Array.from(
            heading.querySelectorAll("p, div, span")
        ).find(node =>
            node.textContent.trim().toLowerCase() ===
            "based on ipos currently available"
        );

        if (description && !meta.contains(description)) {
            meta.prepend(description);
        }

        const freshness = Array.from(
            dashboard.querySelectorAll("div, p, span")
        ).find(node =>
            node.children.length <= 1 &&
            /^Data is (fresh|stale)/i.test(
                node.textContent.trim()
            )
        );

        if (freshness && !meta.contains(freshness)) {
            meta.appendChild(freshness);
        }

        document.querySelectorAll("button").forEach(button => {

            const label = button.textContent.trim().toLowerCase();

            if (
                !button.closest("#iv7MainNavigation") &&
                (label === "calendar" || label === "close calendar")
            ) {
                button.hidden = true;
                button.style.setProperty(
                    "display", "none", "important"
                );
            }

        });
    }

    let pending = false;

    function schedule() {
        if (pending) return;
        pending = true;

        requestAnimationFrame(() => {
            pending = false;
            compactOverview();
        });
    }

    function start() {
        compactOverview();

        new MutationObserver(schedule).observe(
            document.body,
            {childList: true, subtree: true}
        );
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }

})();
