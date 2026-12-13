
(function () {
    "use strict";

    const definitions = {
        "GMP": "Grey Market Premium: unofficial premium quoted before listing. It is not an exchange-traded price or a guaranteed listing return.",

        "GMP %": "Grey market premium divided by the IPO issue price, expressed as a percentage.",

        "QIB": "Qualified Institutional Buyers: eligible institutional investors participating in the IPO.",

        "NII": "Non-Institutional Investors: investors applying under the non-institutional category.",

        "Retail": "Subscription demand from eligible retail individual investors.",

        "Subscription": "Applications or bids received relative to shares offered. A value of 5x represents demand five times the relevant offer quantity.",

        "P/E": "Price-to-earnings ratio. Share price divided by earnings per share.",

        "EPS": "Earnings per share: profit attributable to ordinary shareholders divided by the relevant number of shares.",

        "ROE": "Return on equity: profitability relative to shareholders' equity.",

        "ROCE": "Return on capital employed: operating profitability relative to capital employed.",

        "ROIC": "Return on invested capital: after-tax operating profit relative to invested capital.",

        "PEG": "Price-to-earnings ratio relative to the earnings growth rate. Interpretation depends on the growth assumptions used.",

        "PAT": "Profit after tax: earnings remaining after applicable expenses and taxes.",

        "EBITDA": "Earnings before interest, taxes, depreciation and amortisation. It is not the same as cash flow.",

        "CAGR": "Compound annual growth rate: annualised growth between two positive values over a specified period.",

        "Debt-to-Equity": "Borrowings relative to shareholders' equity. Definitions may differ across sources.",

        "Revenue": "Income generated from business operations before deducting relevant expenses.",

        "Net Worth": "The company's reported equity or net assets, subject to its accounting definition.",

        "Issue Price": "The price at which shares are offered in the IPO.",

        "Listing Return": "Percentage change between the issue price and the specified listing price.",

        "Allotment Date": "The scheduled date for determining share allocation.",

        "Lot Size": "The number of shares in one IPO application lot.",

        "Estimated Listing Price": "Issue price plus the recorded grey market premium. This is an unofficial estimate.",

        "Mean Absolute Error": "Average absolute difference between estimates and observed outcomes.",

        "Median": "The middle observation after arranging values in order.",

        "Volatility": "The extent to which recorded values fluctuate over time."
    };

    const dictionary = new Map(
        Object.entries(definitions).map(
            ([key,value]) => [key.toLowerCase(),value]
        )
    );

    let dialog;
    let content;
    let heading;

    function createDialog() {
        dialog = document.createElement("dialog");
        dialog.id = "iq140Dialog";
        dialog.setAttribute("aria-labelledby","iq140Title");

        const header = document.createElement("header");

        heading = document.createElement("h3");
        heading.id = "iq140Title";

        const close = document.createElement("button");
        close.type = "button";
        close.textContent = "Close";
        close.onclick = () => dialog.close();

        content = document.createElement("div");

        header.append(heading,close);
        dialog.append(header,content);
        document.body.appendChild(dialog);

        dialog.addEventListener("click", event => {
            if (event.target === dialog) {
                const r = dialog.getBoundingClientRect();

                if (
                    event.clientX < r.left ||
                    event.clientX > r.right ||
                    event.clientY < r.top ||
                    event.clientY > r.bottom
                ) dialog.close();
            }
        });
    }

    function openDialog(title, node, compact) {
        heading.textContent = title;
        content.replaceChildren(node);

        dialog.classList.toggle(
            "iq140-definition",
            Boolean(compact)
        );

        if (!dialog.open) dialog.showModal();
    }

    function addDefinitions() {
        const selector = [
            "#iv62Terminal",
            "#iv77Distribution",
            "#iv83Sector",
            "#iv7AdvancedComparison",
            "#iv6CompanyResearch",
            ".analysis-v2-grid",
            ".analysis-hero",
            ".history-card"
        ].join(",");

        document.querySelectorAll(selector).forEach(root => {
            root.querySelectorAll(
                "th,dt,small,label,h3,h4,span"
            ).forEach(node => {

                if (
                    node.children.length ||
                    node.dataset.iq140Defined ||
                    node.closest("button,a")
                ) return;

                const label = node.textContent.trim();
                const definition = dictionary.get(
                    label.toLowerCase()
                );

                if (!definition) return;

                node.dataset.iq140Defined = "1";

                const info = document.createElement("button");
                info.type = "button";
                info.className = "iq140-info";
                info.textContent = "i";
                info.title = definition;

                info.setAttribute(
                    "aria-label",
                    "Explain " + label
                );

                info.onclick = event => {
                    event.stopPropagation();

                    const p = document.createElement("p");
                    p.textContent = definition;

                    openDialog(label,p,true);
                };

                node.appendChild(info);
            });
        });
    }

    function addChartControls() {
        document.querySelectorAll(
            ".history-card svg, " +
            ".analysis-v2-grid svg, " +
            "#iv62Terminal svg, " +
            "#iv77Distribution svg, " +
            "#iv83Sector svg"
        ).forEach(svg => {

            if (
                svg.dataset.iq140Chart ||
                svg.closest("button,a,nav")
            ) return;

            const bounds = svg.getBoundingClientRect();

            if (
                bounds.width < 240 ||
                bounds.height < 100
            ) return;

            svg.dataset.iq140Chart = "1";

            const tools = document.createElement("div");
            tools.className = "iq140-chart-tools";

            const button = document.createElement("button");
            button.type = "button";
            button.textContent = "Expand chart";

            button.onclick = () => {
                const clone = svg.cloneNode(true);

                const ids = new Map();

                clone.querySelectorAll("[id]").forEach(node => {
                    const old = node.id;
                    const next = "iq140-expanded-" + old;

                    ids.set(old,next);
                    node.id = next;
                });

                clone.querySelectorAll("*").forEach(node => {
                    Array.from(node.attributes).forEach(attr => {
                        let value = attr.value;

                        ids.forEach((next,old) => {
                            value = value.split(
                                "url(#" + old + ")"
                            ).join(
                                "url(#" + next + ")"
                            );

                            if (value === "#" + old) {
                                value = "#" + next;
                            }
                        });

                        if (value !== attr.value) {
                            node.setAttribute(attr.name,value);
                        }
                    });
                });

                if (!clone.hasAttribute("viewBox")) {
                    clone.setAttribute(
                        "viewBox",
                        "0 0 " + bounds.width +
                        " " + bounds.height
                    );
                }

                const panel = svg.closest(
                    ".history-card,section"
                );

                const title = panel?.querySelector(
                    "h2,h3,h4"
                )?.textContent.trim();

                openDialog(
                    title || "Chart exploration",
                    clone,
                    false
                );
            };

            tools.appendChild(button);
            svg.before(tools);
        });
    }

    let pending = false;

    function schedule() {
        if (pending) return;

        pending = true;

        requestAnimationFrame(() => {
            pending = false;
            addDefinitions();
            addChartControls();
        });
    }

    function start() {
        if (document.getElementById("iq140Dialog")) return;

        createDialog();
        schedule();

        const observer = new MutationObserver(records => {
            if (records.some(record =>
                !dialog.contains(record.target)
            )) schedule();
        });

        observer.observe(document.body,{
            childList:true,
            subtree:true
        });

        document.addEventListener("click",schedule);
        window.addEventListener("resize",schedule);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded",start);
    } else {
        start();
    }
})();
