
(function(){
    "use strict";

    function focusSearch(){
        const input = Array.from(
            document.querySelectorAll("input")
        ).find(node =>
            node.getClientRects().length &&
            /search|find an ipo/i.test(node.placeholder || "")
        );

        if(input){
            input.focus();
            input.scrollIntoView({
                block:"center",
                behavior:matchMedia(
                    "(prefers-reduced-motion: reduce)"
                ).matches?"auto":"smooth"
            });
        }
    }

    function start(){
        document.addEventListener("keydown",event=>{
            if((event.ctrlKey || event.metaKey) &&
               event.key.toLowerCase()==="k"){
                event.preventDefault();
                focusSearch();
            }
        });

        let lastPage = "";

        const observer = new MutationObserver(()=>{
            const page = document.body.dataset.iqPage;

            if(!page || page===lastPage)return;
            lastPage=page;

            requestAnimationFrame(()=>{
                document.querySelectorAll(
                    "[data-iv8-workspace]"
                ).forEach(node=>{
                    if(node.dataset.iv8Workspace!==page ||
                       !node.getClientRects().length)return;

                    node.classList.remove("iq150-enter");
                    void node.offsetWidth;
                    node.classList.add("iq150-enter");
                });
            });
        });

        observer.observe(document.body,{
            attributes:true,
            attributeFilter:["data-iq-page"]
        });
    }

    if(document.readyState==="loading"){
        document.addEventListener("DOMContentLoaded",start);
    }else start();
})();


/* V152 Heading cleanup */

(function(){
    function clean(){
        document.querySelectorAll(
            "h1,h2,h3,h4,.current-gmp-head span,.current-gmp-head small"
        ).forEach(node=>{
            if(node.children.length) return;

            const text = node.textContent.trim();

            if(
                text === "IPO Market Overview" ||
                text === "Latest tracked snapshots"
            ){
                node.classList.add("iq152-redundant");
            }
        });
    }

    function start(){
        clean();

        let pending = false;

        new MutationObserver(()=>{
            if(pending) return;
            pending = true;

            requestAnimationFrame(()=>{
                pending = false;
                clean();
            });
        }).observe(document.body,{
            childList:true,
            subtree:true
        });
    }

    if(document.readyState==="loading"){
        document.addEventListener("DOMContentLoaded",start);
    }else start();
})();


/* V153 Unified market toolbar */

(function(){
    function merge(){
        const head = document.querySelector(".current-gmp-head");

        if(!head) return;

        const stats = document.querySelector(".dashboard .stats");

        const buttons = Array.from(
            head.querySelectorAll("button")
        );

        const table = buttons.find(b =>
            b.textContent.trim().toLowerCase() === "table"
        );

        const grid = buttons.find(b =>
            b.textContent.trim().toLowerCase() === "grid"
        );

        let toggle = null;

        if(table && grid &&
           table.parentElement === grid.parentElement &&
           table.parentElement !== head){

            toggle = table.parentElement;
            toggle.classList.add("iq153-view-toggle");
        }

        if(stats && !head.contains(stats)){
            const dashboard = stats.closest(".dashboard");

            stats.classList.add("iq153-stats");

            if(toggle && toggle.parentElement === head){
                head.insertBefore(stats,toggle);
            }else{
                head.appendChild(stats);
            }

            if(dashboard && !dashboard.textContent.trim() &&
               !dashboard.querySelector("input,button,canvas,table")){
                dashboard.classList.add("iq153-empty-dashboard");
            }
        }

        head.querySelectorAll("span,small,div,p").forEach(node=>{
            if(!node.children.length &&
               node.textContent.trim() === "Latest tracked snapshots"){
                node.classList.add("iq153-hide");
            }
        });
    }

    function start(){
        merge();

        let pending = false;

        new MutationObserver(()=>{
            if(pending) return;
            pending = true;

            requestAnimationFrame(()=>{
                pending = false;
                merge();
            });
        }).observe(document.body,{
            childList:true,
            subtree:true
        });
    }

    if(document.readyState==="loading"){
        document.addEventListener("DOMContentLoaded",start);
    }else start();
})();


/* V155 Reference design */

(function(){
    "use strict";

    const svg = body =>
        '<svg viewBox="0 0 24 24" fill="none" '+
        'stroke="currentColor" stroke-width="1.6" '+
        'stroke-linecap="round" stroke-linejoin="round">'+
        body+'</svg>';

    const icons = {
        ipos: svg('<path d="M3 20h18M5 17v-5h4v5M11 17V8h4v9M17 17V4h4v13M4 8l6-5 4 2 5-3"/>'),

        analytics: svg('<path d="M3 20h18M5 17v-4M10 17V9M15 17V5M20 17V2"/>'),

        compare: svg('<path d="M4 7h16M4 7l4-4M4 7l4 4M20 17H4M20 17l-4-4M20 17l-4 4"/>'),

        historical: svg('<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 2v4M16 2v4M4 9h16M8 13h8M8 17h5"/>'),

        research: svg('<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7"/>'),

        calendar: svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6M17 2v6M3 10h18M8 14h2M14 14h2M8 17h2"/>')
    };

    icons.market = icons.ipos;

    const cube = svg(
        '<path d="M12 2 3 7v10l9 5 9-5V7z"/>'+
        '<path d="m3 7 9 5 9-5M12 12v10"/>'
    );

    function decorate(){

        document.querySelectorAll(
            "#iv7MainNavigation button"
        ).forEach(button => {

            if(button.querySelector(".iq155-nav-icon"))
                return;

            const key = button.textContent.trim().toLowerCase();

            if(!icons[key]) return;

            const icon = document.createElement("span");
            icon.className = "iq155-nav-icon";
            icon.setAttribute("aria-hidden","true");
            icon.innerHTML = icons[key];

            button.prepend(icon);
        });

        document.querySelectorAll(
            "td.name-col"
        ).forEach(cell => {

            const button = cell.querySelector(
                ".company-cell.company-link"
            );

            if(!button ||
               cell.querySelector(".iq155-company-icon"))
                return;

            const name = button.textContent.trim();
            const icon = document.createElement("span");

            icon.className = "iq155-company-icon";
            icon.setAttribute("aria-hidden","true");
            icon.title = "Decorative company icon";

            if(/appl containers/i.test(name)){
                icon.innerHTML = cube;
                icon.style.setProperty("--icon-bg","#bed8ff");
                icon.style.setProperty("--icon-color","#2469db");

            }else if(/sil+verton/i.test(name)){
                icon.textContent = "S";
                icon.style.setProperty("--icon-bg","#edf0f5");
                icon.style.setProperty("--icon-color","#397de9");

            }else if(/svatantra/i.test(name)){
                icon.innerHTML = svg(
                    '<path stroke="#d57948" stroke-width="3" d="M5 21C20 16 3 8 16 3"/>'+
                    '<path stroke="#2866a3" stroke-width="3" d="M10 21C25 16 8 8 21 3"/>'
                );

                icon.style.setProperty("--icon-bg","#e9edf4");

            }else{
                const initials = name
                    .replace(/[^a-zA-Z0-9 ]/g,"")
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0,2)
                    .map(word=>word[0].toUpperCase())
                    .join("");

                icon.textContent = initials || "IQ";

                const hue = Array.from(name).reduce(
                    (sum,char)=>sum+char.charCodeAt(0),0
                ) % 360;

                icon.style.setProperty(
                    "--icon-bg",`hsl(${hue} 48% 88%)`
                );

                icon.style.setProperty(
                    "--icon-color",`hsl(${hue} 55% 34%)`
                );
            }


    const identity = document.createElement("div");
    identity.className = "iq156-identity";

    const details = document.createElement("div");
    details.className = "iq156-details";

    while(cell.firstChild){
        details.appendChild(cell.firstChild);
    }

    identity.append(icon,details);
    cell.appendChild(identity);

        });

        document.querySelectorAll(
            "td.gmp-cell"
        ).forEach(cell => {

            if(cell.querySelector(".iq155-gmp"))
                return;

            const value = cell.textContent
                .replace(/,/g,"")
                .match(/[-\u2212]?\s*\u20b9?\s*[-\u2212]?\s*\d+(?:\.\d+)?/);

            const number = value
                ? Number(value[0].replace(/[^\d.\-\u2212]/g,"")
                    .replace("\u2212","-"))
                : NaN;

            const capsule = document.createElement("span");

            capsule.className = "iq155-gmp "+
                (number>0?"positive":
                 number<0?"negative":"neutral");

            while(cell.firstChild)
                capsule.appendChild(cell.firstChild);

            cell.appendChild(capsule);
        });

        document.querySelectorAll(
            "td.name-col"
        ).forEach(cell=>{

            const row = cell.closest("tr");
            const anchor = row && row.lastElementChild;

            if(!anchor ||
               anchor.querySelector(".iq155-anchor"))
                return;

            if(!/^[\u2713\u2714]$/.test(
                anchor.textContent.trim()
            )) return;

            const check = document.createElement("span");
            check.className = "iq155-anchor";
            check.textContent = "\u2713";
            check.title = "Anchor participation";
            check.setAttribute("aria-label","Anchor participation: yes");

            anchor.replaceChildren(check);
        });
    }

    function start(){
        let pending = false;

        decorate();

        new MutationObserver(()=>{
            if(pending)return;
            pending=true;

            requestAnimationFrame(()=>{
                pending=false;
                decorate();
            });
        }).observe(document.body,{
            childList:true,
            subtree:true
        });
    }

    if(document.readyState==="loading"){
        document.addEventListener("DOMContentLoaded",start);
    }else start();

})();


/* V161 Unified market */

(function(){

    function arrange(){

        const head = document.querySelector(
            ".current-gmp-head"
        );

        const stats = document.querySelector(
            ".iq153-stats"
        );

        const view = document.querySelector(
            ".iq153-view-toggle"
        );

        const filters = document.getElementById(
            "iv7MarketToolbar"
        );

        if(!head || !stats || !view || !filters)
            return;

        if([stats,view,filters].some(el=>el.contains(head)))
            return;

        head.classList.add("iq161-head");

        let group = head.querySelector(
            ":scope > .iq161-brand-controls"
        );

        if(!group){
            group = document.createElement("div");
            group.className = "iq161-brand-controls";
            head.prepend(group);
        }

        Array.from(head.children).forEach(el=>{

            if(el===group || el===stats ||
               el===view || el===filters)
                return;

            if(el.contains(stats) ||
               el.contains(view) ||
               el.contains(filters))
                return;

            group.appendChild(el);
        });

        [stats,view,filters].forEach(el=>{
            if(el.parentElement!==head){
                head.appendChild(el);
            }
        });

        filters.querySelectorAll("button").forEach(btn=>{

            const label = btn.textContent.trim();

            if(/^(comfortable|compact|dense) view$/i.test(label)){
                btn.classList.add("iq161-hidden");
            }

            if(label==="Reset"){
                btn.title="Reset filters";
            }
        });

        filters.querySelectorAll("span,small").forEach(el=>{
            if(/^\d+\s+of\s+\d+\s+IPOs$/i.test(
                el.textContent.trim()
            )){
                el.classList.add("iq161-count");
            }
        });
    }

    function start(){

        let pending=false;

        arrange();

        new MutationObserver(()=>{
            if(pending)return;

            pending=true;

            requestAnimationFrame(()=>{
                pending=false;
                arrange();
            });

        }).observe(document.body,{
            childList:true,
            subtree:true
        });
    }

    if(document.readyState==="loading"){
        document.addEventListener("DOMContentLoaded",start);
    }else{
        start();
    }

})();
