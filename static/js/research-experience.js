
(function () {
    "use strict";

    const headings = /^(company intelligence|document research|ai research|research narrative|business overview|risk factors|company research|official documents|news intelligence)(?:\s*[:\-].*)?$/i;

    function improveResearch() {

        const root = document.getElementById("resultBox");

        if (!root) return;

        root.querySelectorAll("h2,h3,h4").forEach(heading => {

            const title = heading.textContent.trim();

            if (!headings.test(title)) return;

            const panel = heading.closest(".block,.card");

            if (!panel || panel === root) return;

            if (panel.dataset.iv43Ready) return;

            if (panel.querySelector("details.iv43-research")) return;

            if (panel.querySelectorAll("h2,h3").length > 1) return;

            if (panel.querySelector("form,input,select,textarea")) return;

            panel.dataset.iv43Ready = "true";

            const details = document.createElement("details");
            details.className = "iv43-research";

            const summary = document.createElement("summary");

            const name = document.createElement("span");
            name.textContent = title;

            const icon = document.createElement("span");
            icon.className = "iv43-chevron";
            icon.textContent = "+";
            icon.setAttribute("aria-hidden","true");

            summary.append(name,icon);

            const content = document.createElement("div");
            content.className = "iv43-content";

            while (panel.firstChild) {
                content.append(panel.firstChild);
            }

            details.append(summary,content);
            panel.append(details);

            details.addEventListener("toggle", () => {
                icon.textContent = details.open ? "-" : "+";
            });
        });
    }

    let pending = false;

    function schedule() {

        if (pending) return;

        pending = true;

        requestAnimationFrame(() => {
            pending = false;
            improveResearch();
        });
    }

    function start() {

        improveResearch();

        new MutationObserver(schedule).observe(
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
