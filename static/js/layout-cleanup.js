
(function () {

    "use strict";

    function improveLayout() {

        const anchor = document.querySelector(
            ".iv-valuation-panel"
        );

        if (anchor && anchor.parentElement) {

            anchor.parentElement
                .querySelectorAll("table")
                .forEach(table => {

                    if (table.parentElement.matches(
                        ".iv6-responsive-table, .iv6-table-wrap"
                    )) return;

                    const wrapper =
                        document.createElement("div");

                    wrapper.className =
                        "iv6-responsive-table";

                    table.parentNode.insertBefore(
                        wrapper, table
                    );

                    wrapper.append(table);
                });
        }

        const historical = document.getElementById(
            "historicalIntelligence"
        );

        const workspace = document.getElementById(
            "iv6Workspace"
        );

        if (!historical || !historical.parentElement)
            return;

        const parent = historical.parentElement;

        const footer = Array.from(parent.children)
            .find(node => node.matches("footer"));

        if (footer && footer !== parent.lastElementChild) {

            parent.append(footer);
        }
    }

    let scheduled = false;

    function schedule() {

        if (scheduled) return;

        scheduled = true;

        requestAnimationFrame(() => {

            scheduled = false;

            improveLayout();
        });
    }

    function start() {

        improveLayout();

        new MutationObserver(schedule).observe(
            document.body,
            {
                childList: true,
                subtree: true
            }
        );
    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded", start
        );

    } else {

        start();
    }

})();


// V6 FOOTER POSITION CORRECTION

(function () {

    function moveFooter() {

        const historical = document.getElementById(
            "historicalIntelligence"
        );

        if (!historical) return;

        const parent = historical.parentElement;

        if (!parent) return;

        const footer = Array.from(parent.children)
            .find(node => {

                if (node.matches(
                    "footer, .footer, #footer"
                )) return true;

                const text = node.textContent.trim();

                return (
                    text.length < 1500 &&
                    text.includes("Developed by") &&
                    text.includes("investment advice")
                );
            });

        if (
            footer &&
            footer !== parent.lastElementChild
        ) {
            parent.append(footer);
        }
    }

    function start() {

        moveFooter();

        let pending = false;

        new MutationObserver(() => {

            if (pending) return;

            pending = true;

            requestAnimationFrame(() => {

                pending = false;

                moveFooter();
            });

        }).observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded", start
        );

    } else {

        start();
    }

})();


// V6 DASHBOARD VIEW CONTROLLER

(function () {

    "use strict";

    let hiddenSections = new Set();

    function findHeading(pattern) {

        return Array.from(
            document.querySelectorAll("h1,h2,h3,h4")
        ).find(node =>
            pattern.test(node.textContent.trim())
        );
    }

    function commonParent(a, b) {

        let node = a;

        while (node && !node.contains(b)) {

            node = node.parentElement;
        }

        return node;
    }

    function directChild(parent, node) {

        while (
            node &&
            node.parentElement !== parent
        ) {
            node = node.parentElement;
        }

        return node;
    }

    function visible(node) {

        return Boolean(
            node &&
            node.getClientRects().length &&
            getComputedStyle(node).visibility !== "hidden"
        );
    }

    function restoreDashboard() {

        hiddenSections.forEach(node => {

            node.classList.remove(
                "iv6-dashboard-hidden"
            );
        });

        hiddenSections.clear();
    }

    function updateView() {

        const back = Array.from(
            document.querySelectorAll(
                "button, a, [role='button']"
            )
        ).find(node =>
            /back to dashboard/i.test(
                node.textContent
            ) && visible(node)
        );

        if (!back) {

            restoreDashboard();

            return;
        }

        const market = findHeading(
            /^IPO Market Overview$/i
        );

        const valuation = document.querySelector(
            ".iv-valuation-panel"
        );

        if (!market || !valuation) return;

        const parent = commonParent(
            valuation, market
        );

        if (!parent) return;

        const companyRoot = directChild(
            parent, valuation
        );

        const marketRoot = directChild(
            parent, market
        );

        if (
            !companyRoot ||
            !marketRoot ||
            companyRoot === marketRoot
        ) return;

        const children = Array.from(
            parent.children
        );

        const marketIndex = children.indexOf(
            marketRoot
        );

        if (
            marketIndex <= children.indexOf(companyRoot)
        ) return;

        children.slice(marketIndex).forEach(node => {

            if (
                node.matches(
                    "script, style, footer, link"
                ) ||
                node.contains(back) ||
                node.contains(valuation)
            ) return;

            const text = node.textContent.trim();

            if (
                text.length < 1500 &&
                text.includes("Developed by") &&
                text.includes("investment advice")
            ) return;

            const dashboardSection = (
                node === marketRoot ||
                /Current IPO GMP|GMP Leaders|Lowest GMP|GMP Intelligence|Subscription Intelligence|IPO Comparison Intelligence|Historical Market Intelligence|Historical Data Reliability|V6 Research Workspace/i.test(text)
            );

            if (!dashboardSection) return;

            node.classList.add(
                "iv6-dashboard-hidden"
            );

            hiddenSections.add(node);
        });
    }

    let pending = false;

    function schedule() {

        if (pending) return;

        pending = true;

        requestAnimationFrame(() => {

            pending = false;

            updateView();
        });
    }

    function start() {

        document.addEventListener(
            "click", schedule
        );

        new MutationObserver(schedule).observe(
            document.body,
            {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ["style", "hidden"]
            }
        );

        updateView();
    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded", start
        );

    } else {

        start();
    }

})();


// V6 FINANCIAL CONSOLIDATION

(function () {

    function consolidate() {

        const headings = document.querySelectorAll(
            "h2, h3, h4"
        );

        const primary = Array.from(headings).find(
            h => h.textContent.trim() === "Valuation Intelligence"
        );

        if (!primary) return;

        headings.forEach(heading => {

            if (
                heading.textContent.trim() !==
                "Advanced Valuation Intelligence"
            ) return;

            const panel = heading.closest(".iv6-panel");

            if (!panel || panel.dataset.consolidated) return;

            if (panel.contains(primary)) return;

            const details = document.createElement("details");
            details.className = "iv6-valuation-details";

            const summary = document.createElement("summary");

            summary.textContent =
                "Additional Valuation Metrics and Methodology";

            panel.dataset.consolidated = "true";

            panel.before(details);
            details.append(summary, panel);

        });
    }

    let pending = false;

    function schedule() {

        if (pending) return;

        pending = true;

        requestAnimationFrame(() => {
            pending = false;
            consolidate();
        });
    }

    function start() {

        consolidate();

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


// V6 RESEARCH CONSOLIDATION FINAL

(function () {

    function consolidateResearch() {

        const root = document.getElementById("resultBox");

        if (!root) return;

        const headings = root.querySelectorAll("h2,h3,h4");

        headings.forEach(heading => {

            if (
                heading.textContent.trim() !==
                "AI Research Intelligence"
            ) return;

            const panel = heading.closest(
                "section, .hist-panel, .iv6-panel"
            );

            if (!panel || panel.dataset.researchConsolidated)
                return;

            if (panel.querySelectorAll("h2,h3,h4").length > 1)
                return;

            const details = document.createElement("details");

            details.className = "iv6-valuation-details";

            const summary = document.createElement("summary");

            summary.textContent =
                "AI Research ? Additional Analysis";

            panel.dataset.researchConsolidated = "true";

            panel.before(details);

            details.append(summary, panel);

        });
    }

    let pending = false;

    function schedule() {

        if (pending) return;

        pending = true;

        requestAnimationFrame(() => {

            pending = false;

            consolidateResearch();

        });
    }

    function start() {

        consolidateResearch();

        new MutationObserver(schedule).observe(
            document.body,
            {childList: true, subtree: true}
        );
    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded", start
        );

    } else {

        start();
    }

})();


// V6 FINANCIAL METHODOLOGY LABELS

(function () {

    function updateLabels() {

        const root = document.getElementById("resultBox");

        if (!root) return;

        const labels = {
            "ROE": "Reported ROE",
            "ROCE": "Reported ROCE",
            "DEBT / EQUITY": "Reported Debt / Equity",
            "Calculated ROE": "Calculated Annual ROE",
            "Debt-to-Equity": "Calculated Annual Debt / Equity"
        };

        root.querySelectorAll(
            "span, small, label, div, td, th"
        ).forEach(node => {

            if (node.children.length) return;

            const text = node.textContent.trim();

            if (Object.hasOwn(labels, text)) {

                node.textContent = labels[text];

                node.title =
                    "Reported and calculated ratios may use " +
                    "different periods and calculation bases.";

            }
        });
    }

    let pending = false;

    function schedule() {

        if (pending) return;

        pending = true;

        requestAnimationFrame(() => {

            pending = false;

            updateLabels();

        });
    }

    function start() {

        updateLabels();

        new MutationObserver(schedule).observe(
            document.body,
            {childList: true, subtree: true}
        );
    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded", start
        );

    } else {

        start();
    }

})();


// V6 FINAL LABEL CORRECTIONS

(function () {

    let pending = false;

    function update() {

        pending = false;

        const root = document.getElementById("resultBox");

        if (!root) return;

        root.querySelectorAll("summary").forEach(node => {

            const value = node.textContent.trim();

            if (
                value === "AI Research ? Additional Analysis"
            ) {

                node.textContent =
                    "AI Research - Additional Analysis";

            }

        });

        const labels = {
            "Pat Growth": "PAT Growth",
            "Reported Roce": "Reported ROCE",
            "Calculated Roe": "Calculated ROE",
            "Calculated Debt Equity": "Calculated Debt / Equity",
            "Pe Post Issue": "Post-Issue P/E",
            "Peer Median Pe": "Peer Median P/E",
            "Peer Premium Pct": "Peer P/E Premium",
            "Ev Ebitda": "EV / EBITDA",
            "Roic": "ROIC",
            "Pbv": "P/BV"
        };

        root.querySelectorAll(
            "span, div, td, th"
        ).forEach(node => {

            if (node.children.length) return;

            const value = node.textContent.trim();

            if (Object.prototype.hasOwnProperty.call(
                labels, value
            )) {

                node.textContent = labels[value];

            }

        });

    }

    const observer = new MutationObserver(() => {

        if (pending) return;

        pending = true;

        requestAnimationFrame(update);

    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    update();

})();


// V6 PRINT RESEARCH EXPANSION

(function () {

    let printStates = [];

    window.addEventListener("beforeprint", function () {

        if (printStates.length) return;

        const root = document.getElementById("resultBox");

        if (!root) return;

        printStates = Array.from(
            Array.from(root.querySelectorAll("details"))
                .filter(node =>
                    !node.closest(".document-research-results")
                )
        ).map(node => ({
            node: node,
            open: node.open
        }));

        printStates.forEach(item => {

            item.node.open = true;

        });

    });

    window.addEventListener("afterprint", function () {

        printStates.forEach(item => {

            if (item.node.isConnected) {

                item.node.open = item.open;

            }

        });

        printStates = [];

    });

})();



// V6 AUTOMATIC RESEARCH LOADING

(function () {

    const loaders = [

        
        
        
        ];

    const processed = new WeakSet();
    const pending = new Set();

    let scheduled = false;

    function updateStatus(root) {

        let status = root.querySelector(
            ".iv6-research-loading-status"
        );

        if (!status) {

            status = document.createElement("div");
            status.className = "iv6-research-loading-status";
            status.setAttribute("aria-live", "polite");

            root.prepend(status);

        }

        status.textContent = pending.size
            ? "Loading research sections: " + pending.size
            : "Detailed research is available on demand.";

        let printButton = root.querySelector(
            ".iv6-complete-print"
        );

        if (!printButton) {

            printButton = document.createElement("button");

            printButton.type = "button";
            printButton.className = "iv6-complete-print";
            printButton.textContent = "Print Current View";

            printButton.addEventListener("click", async () => {

                await Promise.allSettled(
                    Array.from(pending)
                );

                window.print();

            });

            // V307: Print button insertion disabled.

        }

        printButton.disabled = pending.size > 0;

    }

    function scan() {

        const root = document.getElementById("resultBox");

        if (!root) return;

        let found = false;

        for (const [name, selector] of loaders) {

            const button = root.querySelector(
                'button[onclick="' + name + '(this)"]'
            );

            if (!button) continue;

            found = true;

            if (
                processed.has(button)
                || button.disabled
            ) continue;

            const loader = window[name];

            if (typeof loader !== "function") continue;

            processed.add(button);

            const task = Promise.resolve()
                .then(() => loader(button))
                .catch(error => {

                    console.warn(
                        "Automatic research failed:",
                        name, error
                    );

                })
                .finally(() => {

                    pending.delete(task);

                    if (button.isConnected) {
                        updateStatus(root);
                    }

                });

            pending.add(task);

        }

        if (found) updateStatus(root);

    }

    function schedule() {

        if (scheduled) return;

        scheduled = true;

        requestAnimationFrame(() => {

            scheduled = false;

            const root = document.getElementById("resultBox");

            if (!root) return;

            const hasNew = loaders.some(([name]) => {

                const button = root.querySelector(
                    'button[onclick="' + name + '(this)"]'
                );

                return button
                    && !button.disabled
                    && !processed.has(button);

            });

            if (hasNew) scan();

        });

    }

    new MutationObserver(schedule).observe(
        document.body,
        {
            childList: true,
            subtree: true
        }
    );

    schedule();

})();



// V6 FINAL FRONTEND INTEGRATION

(function () {

    const loaded = new WeakSet();
    let scheduled = false;

    function improveReport() {

        const root = document.getElementById("resultBox");
        if (!root) return;

        // Automatically load extended financial research.

        const research = root.querySelector("#iv6CompanyResearch");

        if (research) {

            const button = research.matches("button")
                ? research
                : research.querySelector("button");

            if (button && !button.disabled && !loaded.has(button)) {

                loaded.add(button);
                // Extended research is loaded manually.

            }

        }

        // Improve official document link presentation.

        root.querySelectorAll("a[href]").forEach(link => {

            try {

                const url = new URL(link.href);

                const official = [
                    "nseindia.com",
                    "nsearchives.nseindia.com",
                    "bseindia.com",
                    "www.bseindia.com",
                    "sebi.gov.in",
                    "www.sebi.gov.in"
                ].includes(url.hostname);

                if (official && url.protocol === "https:") {

                    link.target = "_blank";
                    link.rel = "noopener noreferrer";
                    link.classList.add("iv6-official-link");

                }

            } catch (_) {}

        });

        // Improve table accessibility.

        root.querySelectorAll("thead th").forEach(th => {

            th.setAttribute("scope", "col");

        });

    }

    function schedule() {

        if (scheduled) return;

        scheduled = true;

        requestAnimationFrame(() => {

            scheduled = false;
            improveReport();

        });

    }

    new MutationObserver(schedule).observe(
        document.body,
        {childList: true, subtree: true}
    );

    schedule();

})();



// V6 AI RESEARCH AVAILABILITY STATUS

(function () {

    let scheduled = false;

    function update() {

        scheduled = false;

        const root = document.querySelector("#resultBox");

        if (!root) return;

        const outputs = root.querySelectorAll(
            ".ai-research-output"
        );

        for (const output of outputs) {

            const existing = output.querySelector(
                ".iv6-ai-placeholder"
            );

            if (existing) {

                if (output.children.length > 1) {
                    existing.remove();
                }

                continue;
            }

            if (!output.textContent.trim()) {

                const note = document.createElement("p");

                note.className = "iv6-ai-placeholder";

                note.textContent =
                    "Additional AI research has not been " +
                    "generated. The existing company research " +
                    "uses deterministic evidence-based analysis.";

                output.appendChild(note);
            }
        }
    }

    const observer = new MutationObserver(() => {

        if (scheduled) return;

        scheduled = true;

        requestAnimationFrame(update);
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    update();

})();



// V7 COMPACT PRINT PROTECTION

window.addEventListener("beforeprint", function () {

    document.querySelectorAll(
        "#resultBox .iv7-financial-details"
    ).forEach(details => {

        details.open = false;
    });
});

