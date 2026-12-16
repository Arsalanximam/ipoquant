
(function(){

    "use strict";

    const sections = [
        ".iv79-observations",
        ".iv80-evidence"
    ];

    function enhance(panel){

        if(panel.dataset.iv85Ready) return;

        const heading = panel.querySelector(".block-title");

        if(!heading) return;

        panel.dataset.iv85Ready = "1";

        const details = document.createElement("details");
        details.className = "iv85-details";

        const summary = document.createElement("summary");

        const title = document.createElement("strong");
        title.textContent = heading.textContent.trim();

        const indicator = document.createElement("span");
        indicator.className = "iv85-indicator";
        indicator.textContent = "+";

        summary.append(title,indicator);

        const content = document.createElement("div");
        content.className = "iv85-content";

        Array.from(panel.childNodes).forEach(node=>{

            if(node!==heading){
                content.append(node);
            }
        });

        details.append(summary,content);

        details.addEventListener("toggle",()=>{

            indicator.textContent = details.open ? "-" : "+";
        });

        heading.hidden = true;
        panel.append(details);
    }

    function scan(){

        const result = document.getElementById("resultBox");

        if(!result?.classList.contains("show")) return;

        sections.forEach(selector=>{

            result.querySelectorAll(selector).forEach(enhance);
        });
    }

    function start(){

        const style = document.createElement("style");

        style.textContent = `
            #resultBox .iv85-details > summary {
                display:flex;
                align-items:center;
                justify-content:space-between;
                gap:12px;
                cursor:pointer;
                list-style:none;
                padding:4px 0;
                font-size:15px;
            }

            #resultBox .iv85-details > summary::-webkit-details-marker {
                display:none;
            }

            #resultBox .iv85-indicator {
                display:flex;
                align-items:center;
                justify-content:center;
                width:27px;
                height:27px;
                border-radius:8px;
                border:1px solid rgba(216,182,108,.25);
                color:#d8b66c;
                font-size:19px;
            }

            #resultBox .iv85-content {
                padding-top:14px;
            }

            #resultBox .iv85-details[open] > summary {
                padding-bottom:12px;
                border-bottom:1px solid rgba(140,155,180,.15);
            }

            @media print {
                #resultBox .iv85-details > .iv85-content {
                    display:block!important;
                }
            }
        `;

        document.head.append(style);

        let pending = false;

        new MutationObserver(()=>{

            if(pending) return;

            pending = true;

            requestAnimationFrame(()=>{
                pending = false;
                scan();
            });

        }).observe(document.body,{
            childList:true,
            subtree:true
        });

        scan();
    }

    if(document.readyState==="loading"){
        document.addEventListener("DOMContentLoaded",start);
    }else{
        start();
    }

})();
