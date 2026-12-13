
(function () {
    "use strict";

    function install() {

        const root = document.getElementById("iv62Terminal");
        const history = document.getElementById("iv58Intelligence");

        if (!root || !history) return;
        if (document.getElementById("iv66Navigation")) return;

        const header = root.querySelector(".iv62-heading");
        const grid = root.querySelector(".iv62-grid");

        if (!header || !grid) return;

        const nav = document.createElement("div");
        nav.id = "iv66Navigation";

        nav.innerHTML = `
            <button data-view="overview">Overview</button>
            <button data-view="gmp">Grey Market Premium History</button>
            <button data-view="quality">Data Quality</button>
        `;

        header.after(nav);

        const panels = {
            metrics:root.querySelector(".iv62-metrics"),
            movement:document.getElementById("iv62Movement")?.parentElement,
            accuracy:document.getElementById("iv62Accuracy")?.parentElement,
            coverage:document.getElementById("iv62Coverage")?.parentElement,
            health:document.getElementById("iv62Health")?.parentElement,
            outcomes:root.querySelector(".iv62-history")
        };

        if (Object.values(panels).some(p=>!p)) {
            nav.remove();
            return;
        }

        history.classList.add("iv66-managed");

        function show(view) {

            const visible = {
                overview:["metrics","movement","accuracy","outcomes"],
                gmp:[],
                quality:["coverage","health"]
            }[view];

            Object.entries(panels).forEach(([key,node])=>{
                node.classList.toggle(
                    "iv66-hidden",!visible.includes(key)
                );
            });

            grid.classList.toggle("iv66-hidden",view==="gmp");

            history.classList.toggle(
                "iv66-hidden",view!=="gmp"
            );

            nav.querySelectorAll("button").forEach(btn=>{
                const active = btn.dataset.view===view;
                btn.classList.toggle("iv66-active",active);
                btn.setAttribute("aria-pressed",String(active));
            });

            root.dataset.iv66View = view;
        }

        nav.addEventListener("click",event=>{
            const btn = event.target.closest("button[data-view]");
            if (btn) show(btn.dataset.view);
        });

        show("overview");
    }

    let pending = false;

    function schedule() {
        if (pending) return;
        pending = true;
        requestAnimationFrame(()=>{
            pending = false;
            install();
        });
    }

    function start() {
        new MutationObserver(schedule).observe(document.body,{
            childList:true,
            subtree:true
        });
        schedule();
    }

    if (document.readyState==="loading") {
        document.addEventListener("DOMContentLoaded",start);
    } else {
        start();
    }
})();
