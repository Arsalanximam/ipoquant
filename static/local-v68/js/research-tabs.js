

// V7 CONSOLIDATED WORKSPACE

(function () {

    const categories = [
        "Overview",
        "Financials",
        "Valuation",
        
        "Research",
        "News"];

    let active = "Overview";
    let lastHero = null;
    let scheduled = false;

    function classify(el) {

        if(el.dataset.panel83)
            return el.dataset.panel83

        if(el.matches(".quant61-evidence,.financial-intelligence"))
            return "Financials"

        if(el.matches(".iv6-valuation-details"))
            return "Valuation"
        

        if (el.matches(".analysis-hero, .ipo-info-strip, .facts52"))
            return "Overview";

        if (el.matches(".result-header, .block.verdict"))
            return "Data Quality";

        if (el.matches(".analysis-v2-grid, .decision-panel, .methodology"))
            return "Research";

        if (el.matches(".detail-grid, .history-card"))
            return "Overview";

        if (el.matches("[data-news-company]"))
            return "News";

        if (el.matches("[data-research-company], [data-narrative-company]"))
            return "Research";

        if (el.matches(".iv6-historical-financial, .iv6-extracted-analytics"))
            return "Financials";

        const heading = (
            el.querySelector(
                "h2,h3,h4,.block-title,.iv-title,.section-title"
            )?.textContent || ""
        ).toLowerCase();

        if (/news|headline/.test(heading))
            return "News";

        if (/data quality|data intelligence|source transparency|evidence quality/.test(heading))
            return "Data Quality";

        if (/valuation|peer comparison/.test(heading))
            return "Valuation";

        if (/financial|earnings|profitability|cash flow|balance sheet/.test(heading))
            return "Financials";

        if (/subscription|momentum|gmp|demand/.test(heading))
            return "Overview";

        return "Research";
    }

    function update() {

        scheduled = false;

        const root = document.getElementById("resultBox");

        if (!root) return;

        const hero = root.querySelector(".analysis-hero");

        if (!hero) return;

        if (hero !== lastHero) {

            active = "Overview";
            lastHero = hero;
        }

        root.classList.add("iv7-workspace");

        let nav = root.querySelector(".iv7-navigation");

        if (!nav) {

            nav = document.createElement("nav");

            nav.className = "iv7-navigation";

            for (const name of categories) {

                const button = document.createElement("button");

                button.type = "button";
                button.textContent = name;
                button.dataset.tab = name;

                button.addEventListener("click", () => {

                    active = name;
                    update();
                });

                nav.appendChild(button);
            }

            hero.after(nav);
        }

        for (const el of Array.from(root.children)) {

            if (el === hero || el === nav)
                continue;

            if (el.matches(
                "script,style,.iv6-complete-print,.iv7-report-actions"
            )) continue;

            const category = classify(el);

            el.dataset.iv7Category = category;

            el.classList.toggle(
                "iv7-tab-hidden",
                category !== active
            );
        }

        for (const button of nav.children) {

            const selected = button.dataset.tab === active;

            button.classList.toggle("iv7-active", selected);

            button.setAttribute(
                "aria-pressed",
                String(selected)
            );
        }

        root.dataset.activeTab = active;
    }

    function schedule() {

        if (scheduled) return;

        scheduled = true;

        requestAnimationFrame(update);
    }

    new MutationObserver(schedule).observe(
        document.body,
        {childList:true, subtree:true}
    );

    schedule();

})();



// V7 FINANCIAL CONSOLIDATION

(function () {

    let scheduled = false;

    function collapsePanel(panel, title) {

        if (!panel || panel.dataset.iv7Collapsed)
            return;

        panel.dataset.iv7Collapsed = "true";

        const details = document.createElement("details");
        details.className = "iv7-financial-details";

        const summary = document.createElement("summary");
        summary.textContent = title;

        details.appendChild(summary);

        while (panel.firstChild) {
            details.appendChild(panel.firstChild);
        }

        panel.appendChild(details);
    }

    function consolidate() {

        scheduled = false;

        const root = document.getElementById("resultBox");

        if (!root) return;

        collapsePanel(
            root.querySelector(".iv6-historical-financial"),
            "Historical financial statements and ratios"
        );

        collapsePanel(
            root.querySelector(".iv6-extracted-analytics"),
            "Document-derived financial evidence"
        );

        const panels = Array.from(root.children);

        for (const panel of panels) {

            const heading = (
                panel.querySelector(
                    "h2,h3,.block-title,.section-title"
                )?.textContent || ""
            ).trim().toLowerCase();

            if (panel.matches(
                ".iv6-historical-financial,.iv6-extracted-analytics"
            )) continue;

            if (/^financial intelligence$/.test(heading)) {

                collapsePanel(
                    panel,
                    "Detailed financial ratios and analysis"
                );
            }
        }
    }

    function schedule() {

        if (scheduled) return;

        scheduled = true;

        requestAnimationFrame(consolidate);
    }

    new MutationObserver(schedule).observe(
        document.body,
        {childList:true, subtree:true}
    );

    schedule();

})();



// V7 PROFESSIONAL REPORT

(function () {

    function setup() {

        const root = document.getElementById("resultBox");

        if (!root) return;

        const nav = root.querySelector(".iv7-navigation");

        if (!nav || root.querySelector(".iv7-report-actions"))
            return;

        const actions = document.createElement("div");
        actions.className = "iv7-report-actions";

        function addButton(label, fullReport) {

            const button = document.createElement("button");

            button.type = "button";
            button.textContent = label;

            button.addEventListener("click", () => {

                document.body.classList.toggle(
                    "iv7-print-summary",
                    fullReport
                );

                window.print();
            });

            actions.appendChild(button);
        }

        addButton("Print Current View", false);
        addButton("Print Research Summary", true);

        root.append(actions);
    }

    window.addEventListener("afterprint", () => {

        document.body.classList.remove(
            "iv7-print-summary"
        );
    });

    new MutationObserver(setup).observe(
        document.body,
        {childList:true, subtree:true}
    );

    setup();

})();

