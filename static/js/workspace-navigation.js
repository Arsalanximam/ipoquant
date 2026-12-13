

// V8 RESPONSIVE WORKSPACE NAVIGATION

(function () {

    const tabs = [
        ["market", "IPOs"],
        ["analytics", "Analytics"],
        ["comparison", "Compare"],
        ["historical", "Historical"],
        ["research", "Research"],
        ["calendar", "Calendar"]
    ];

    let active = "market";
    let scheduled = false;

    function register(node, category) {

        if (node) {
            node.dataset.iv8Workspace = category;
        }
    }

    function discover() {

        const wrap = document.querySelector(".wrap");
        const dashboard = document.querySelector(".dashboard");

        if (!wrap || !dashboard) return;

        const sections = [
            ["ipoComparison", "comparison"],
            ["historicalIntelligence", "historical"],
            ["ivReliability", "historical"],
            ["iv6Workspace", "research"],
            ["iv7HistoricalExplorer", "historical"],
            ["iv7PersonalResearch", "research"],
            ["iv7AdvancedComparison", "comparison"]
        ];

        const footer = wrap.querySelector(".developed-by");

        sections.forEach(([id, category]) => {

            const node = document.getElementById(id);

            if (!node) return;

            register(node, category);

            if (node.parentElement !== wrap) {

                if (footer) footer.before(node);
                else wrap.appendChild(node);
            }
        });

        register(
            dashboard.querySelector(".section-head"),
            "market"
        );

        register(
            dashboard.querySelector(".stats"),
            "market"
        );

        register(
            document.getElementById("currentGmpTableView")
                ?.closest(".card"),
            "market"
        );

        register(
            document.getElementById("leadersBox")
                ?.closest(".grid"),
            "analytics"
        );

        register(
            document.getElementById("weeklyGmpSection"),
            "analytics"
        );

        register(
            document.getElementById("subscriptionIntelSection"),
            "analytics"
        );

        const toolbar = document.getElementById(
            "iv7MarketToolbar"
        );

        const tableWrap = document.getElementById(
            "currentGmpTableView"
        );

        if (toolbar && tableWrap &&
            tableWrap.contains(toolbar)) {

            tableWrap.before(toolbar);
        }
    }

    function apply() {

        // V133 WORKSPACE FIX
        document.body.dataset.iqPage = active;

        const hero = document.querySelector(".hero");

        if (hero) {
            hero.classList.toggle(
                "iq133-hidden",
                active !== "market"
            );
        }


        // V25 WORKSPACE SEARCH VISIBILITY

        const searchInput = Array.from(
            document.querySelectorAll("input")
        ).find(input =>
            (input.placeholder || "").startsWith("Search IPO")
        );

        if (searchInput) {

            let container = searchInput.parentElement;

            while (container && container !== document.body) {

                const analyze = Array.from(
                    container.querySelectorAll("button")
                ).find(button =>
                    button.textContent.trim() === "Analyze"
                );

                if (analyze) break;

                container = container.parentElement;
            }

            if (
                container &&
                container !== document.body &&
                !container.matches(".wrap, .dashboard") &&
                !container.querySelector(".dashboard")
            ) {
                if (active === "market" || active === "calendar") {
                    container.style.setProperty(
                        "display", "none", "important"
                    );
                } else {
                    container.style.removeProperty("display");
                }
            }
        }


        discover();

        const stats = document.querySelector(".dashboard .stats");

        if (stats) {
            stats.classList.toggle(
                "iq133-hidden",
                active !== "market"
            );
        }

        const wrap = document.querySelector(".wrap");

        if (wrap) {
            const footerItems = [
                wrap.querySelector(".developed-by"),
                wrap.querySelector(".disclaimer")
            ].filter(Boolean);

            const lastItems = Array.from(wrap.children)
                .slice(-footerItems.length);

            if (
                footerItems.length &&
                !footerItems.every(
                    (node, i) => node === lastItems[i]
                )
            ) {
                footerItems.forEach(node => wrap.appendChild(node));
            }
        }


        document.querySelectorAll(
            "[data-iv8-workspace]"
        ).forEach(node => {

            node.classList.toggle(
                "iv8-workspace-hidden",
                node.dataset.iv8Workspace !== active
            );
        });

        document.querySelectorAll(
            "#iv7MainNavigation button"
        ).forEach(button => {

            const selected =
                button.dataset.tab === active;

            button.classList.toggle(
                "iv7-nav-active", selected
            );

            button.setAttribute(
                "aria-pressed", String(selected)
            );
        });
    }

    function navigate(category) {

        if (!tabs.some(tab => tab[0] === category)) return;

        const result = document.getElementById("resultBox");

        if (result?.classList.contains("show")) {

            document.getElementById("brandHome")?.click();
        }

        // V56 CALENDAR NAVIGATION FIX
        active = category;

        apply();

        window.scrollTo({
            top: 0,
            behavior: "auto"
        });
    }

    function start() {

        const wrap = document.querySelector(".wrap");
        const header = wrap?.querySelector("header");

        if (!header) return;

        const nav = document.createElement("nav");

        nav.id = "iv7MainNavigation";
        nav.setAttribute("aria-label", "IPO workspaces");

        tabs.forEach(([key,label]) => {

            const button = document.createElement("button");

            button.type = "button";
            button.dataset.tab = key;
            button.textContent = label;

            button.onclick = () => navigate(key);

            nav.appendChild(button);
        });

        header.after(nav);

        document.getElementById("brandHome")
            ?.addEventListener("click", () => {

                active = "market";
                apply();
            });

        apply();

        new MutationObserver(() => {

            if (scheduled) return;

            scheduled = true;

            requestAnimationFrame(() => {

                scheduled = false;
                apply();
            });

        }).observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    window.IPOVerdictWorkspace = {
        navigate,
        refresh: apply
    };

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded", start
        );

    } else {
        start();
    }

})();


// V8 MOBILE VIEW DEFAULT

(function () {

    const mobile = window.matchMedia(
        "(max-width: 800px)"
    );

    function updateView() {

        const button = document.getElementById(
            mobile.matches
                ? "gridViewBtn"
                : "tableViewBtn"
        );

        if (button) button.click();
    }

    function start() {
        updateView();
        mobile.addEventListener("change", updateView);
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded", start
        );
    } else {
        start();
    }

})();
