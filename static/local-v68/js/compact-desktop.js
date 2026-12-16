
(function () {

    function compactLayout() {

        const wrap = document.querySelector(".wrap");
        if (!wrap) return;

        const header = wrap.querySelector("header");
        const table = document.getElementById("currentGmpTableView");

        if (!header || !table) return;

        const buttons = Array.from(
            wrap.querySelectorAll("button")
        );

        const market = buttons.find(
            b => b.textContent.trim() === "Market"
        );

        if (!market) return;

        let nav = market.parentElement;

        while (nav && nav !== wrap) {

            const labels = Array.from(
                nav.querySelectorAll("button")
            ).map(b => b.textContent.trim());

            if (["Market", "Analytics", "Compare",
                 "Historical", "Research"]
                 .every(label => labels.includes(label))
                 && labels.length === 5) {
                break;
            }

            nav = nav.parentElement;
        }

        if (!nav || nav === wrap) return;

        header.classList.add("ivCompactHeader");
        nav.classList.add("ivCompactNavigation");

        const hero = wrap.querySelector(".hero");

        if (hero) {
            hero.classList.add("ivCompactHero");
        }

        const stats = wrap.querySelector(".dashboard .stats");

        if (stats) {
            stats.classList.add("ivCompactStats");
        }

        const media = matchMedia("(min-width: 1100px)");

        function arrange() {

            if (media.matches) {

                if (nav.parentElement !== header) {
                    header.appendChild(nav);
                }

            } else {

                if (nav.parentElement === header) {
                    header.after(nav);
                }
            }
        }

        arrange();

        media.addEventListener("change", arrange);

        document.documentElement.classList.add(
            "ivCompactDesktopReady"
        );
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            () => setTimeout(compactLayout, 200)
        );
    } else {
        setTimeout(compactLayout, 200);
    }

})();


