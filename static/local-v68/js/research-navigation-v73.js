
(function(){
    "use strict";

    const names = [
        "overview",
        "financials",
        "valuation",
        "demand",
        "research",
        "news",
        "data quality"
    ];

    function scan(){

        const result = document.getElementById("resultBox");

        if(!result || !result.classList.contains("show")) return;

        const buttons = Array.from(
            result.querySelectorAll("button,[role='tab']")
        );

        const groups = new Map();

        buttons.forEach(btn=>{

            const label = btn.textContent.trim().toLowerCase();

            if(!names.includes(label)) return;

            const parent = btn.parentElement;

            if(!groups.has(parent)){
                groups.set(parent,new Set());
            }

            groups.get(parent).add(label);
        });

        const candidates = Array.from(groups.entries())
            .filter(([parent,labels])=>
                labels.size>=5 &&
                labels.has("overview") &&
                labels.has("financials") &&
                labels.has("valuation")
            );

        if(candidates.length!==1) return;

        const nav = candidates[0][0];

        if(nav.dataset.iv73Ready) return;

        nav.dataset.iv73Ready = "1";
        nav.classList.add("iv73-research-nav");

        nav.addEventListener("click",event=>{

            const btn = event.target.closest("button,[role='tab']");

            if(!btn || !nav.contains(btn)) return;

            requestAnimationFrame(()=>{
                btn.scrollIntoView({
                    block:"nearest",
                    inline:"nearest",
                    behavior:"instant"
                });
            });
        });
    }

    let pending = false;

    function schedule(){

        if(pending) return;

        pending = true;

        requestAnimationFrame(()=>{
            pending = false;
            scan();
        });
    }

    function start(){

        new MutationObserver(schedule).observe(
            document.body,{
                childList:true,
                subtree:true
            }
        );

        schedule();
    }

    if(document.readyState==="loading"){
        document.addEventListener("DOMContentLoaded",start);
    }else{
        start();
    }
})();
