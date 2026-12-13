
(function(){
    "use strict";

    let records = [];
    let loadedAt = 0;
    let pending = null;

    const normalize = value => String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g,"");

    const fmt = (v,suffix="") =>
        v===null || v===undefined || v===""
        ? "N/A" : String(v)+suffix;

    async function load(){

        if(Date.now()-loadedAt<60000) return records;
        if(pending) return pending;

        pending = (async()=>{

            const controller = new AbortController();
            const timer = setTimeout(()=>controller.abort(),15000);

            try{

                const response = await fetch("/api/ipos",{
                    signal:controller.signal
                });

                if(!response.ok) throw new Error("Market unavailable");

                const data = await response.json();
                const rows = Array.isArray(data) ? data : data.ipos;

                if(!Array.isArray(rows)) throw new Error("Invalid data");

                records = rows.filter(r=>r.company);
                loadedAt = Date.now();

                return records;

            }finally{
                clearTimeout(timer);
                pending = null;
            }
        })();

        return pending;
    }

    function install(input){

        if(input.dataset.iv76Ready) return;

        if(input.hasAttribute("list") ||
           input.getAttribute("role")==="combobox") return;

        input.dataset.iv76Ready = "1";

        const panel = document.createElement("div");

        panel.className = "iv76-suggestions";
        panel.hidden = true;

        document.body.append(panel);

        let matches = [];
        let active = -1;
        let generation = 0;

        function close(){
            generation++;
            panel.hidden = true;
            active = -1;
        }

        function position(){

            const rect = input.getBoundingClientRect();

            panel.style.left = rect.left+"px";
            panel.style.top = rect.bottom+6+"px";
            panel.style.width = rect.width+"px";
        }

        function select(index){

            const row = matches[index];
            if(!row) return;

            input.value = row.company;

            input.dispatchEvent(new Event("input",{
                bubbles:true
            }));

            input.dispatchEvent(new Event("change",{
                bubbles:true
            }));

            close();
        }

        function highlight(){

            panel.querySelectorAll("button").forEach((btn,i)=>{
                btn.classList.toggle("iv76-active",i===active);
            });

            panel.querySelector(".iv76-active")?.scrollIntoView({
                block:"nearest"
            });
        }

        async function render(){

            const token = ++generation;
            const query = normalize(input.value);

            if(!query){
                close();
                return;
            }

            try{
                await load();
            }catch(e){
                if(token===generation) close();
                return;
            }

            if(token!==generation ||
               document.activeElement!==input) return;

            matches = records.filter(r=>
                normalize(r.company).includes(query)
            ).sort((a,b)=>
                Number(normalize(b.company).startsWith(query))-
                Number(normalize(a.company).startsWith(query))
            ).slice(0,8);

            panel.replaceChildren();
            active = -1;

            if(!matches.length){
                close();
                return;
            }

            matches.forEach((r,i)=>{

                const button = document.createElement("button");
                button.type = "button";

                const info = document.createElement("div");
                const name = document.createElement("strong");
                const details = document.createElement("small");

                name.textContent = String(r.company)
                    .replace(/\s+IPO(?:\s+[OCU])?$/i,"");

                details.textContent =
                    fmt(r.status)+" | Price: "+
                    fmt(r.price)+" | Subscription: "+
                    fmt(r.sub_overall,"x");

                info.append(name,details);

                const gmp = document.createElement("span");

                gmp.textContent = fmt(r.gmp_pct,"%");

                gmp.style.color = r.gmp_pct==null ? "#9ca3af" :
                    Number(r.gmp_pct)>0 ? "#83e5b4" :
                    Number(r.gmp_pct)<0 ? "#ffaaaa" : "#d1d5db";

                button.append(info,gmp);

                button.addEventListener("mousedown",e=>{
                    e.preventDefault();
                });

                button.onclick = ()=>select(i);

                panel.append(button);
            });

            position();
            panel.hidden = false;
        }

        input.addEventListener("input",render);
        input.addEventListener("focus",render);

        input.addEventListener("keydown",e=>{

            if(panel.hidden) return;

            if(e.key==="ArrowDown"){
                e.preventDefault();
                active = (active+1)%matches.length;
                highlight();
            }

            if(e.key==="ArrowUp"){
                e.preventDefault();
                active = active<=0 ? matches.length-1 : active-1;
                highlight();
            }

            if(e.key==="Enter" && active>=0){
                e.preventDefault();
                e.stopImmediatePropagation();
                select(active);
            }

            if(e.key==="Escape"){
                close();
            }

        },true);

        input.addEventListener("blur",close);

        window.addEventListener("resize",close);
        window.addEventListener("scroll",close,{passive:true});

        document.addEventListener("pointerdown",e=>{
            if(e.target!==input && !panel.contains(e.target)){
                close();
            }
        });
    }

    function start(){

        const style = document.createElement("style");

        style.textContent = `
            .iv76-suggestions {
                position:fixed;
                z-index:9999;
                max-height:340px;
                overflow-y:auto;
                box-sizing:border-box;
                padding:5px;
                border:1px solid rgba(216,182,108,.30);
                border-radius:14px;
                background:#171e2a;
                box-shadow:0 12px 35px rgba(0,0,0,.35);
                color:#e5e7eb;
            }

            .iv76-suggestions[hidden] {
                display:none!important;
            }

            .iv76-suggestions button {
                display:flex;
                align-items:center;
                justify-content:space-between;
                gap:12px;
                width:100%;
                padding:13px 10px;
                border:0;
                border-bottom:1px solid rgba(150,165,190,.10);
                border-radius:8px;
                background:transparent;
                color:inherit;
                text-align:left;
                cursor:pointer;
            }

            .iv76-suggestions strong {
                display:block;
                font-size:13px;
                font-weight:600;
            }

            .iv76-suggestions small {
                display:block;
                margin-top:5px;
                font-size:11px;
                color:#9ca3af;
            }

            .iv76-suggestions span {
                font-size:15px;
                font-weight:650;
                white-space:nowrap;
            }

            .iv76-suggestions button:hover,
            .iv76-suggestions .iv76-active {
                background:rgba(216,182,108,.10);
            }
        `;

        document.head.append(style);

        document.querySelectorAll("input").forEach(input=>{

            if(/^search ipo/i.test(input.placeholder || "")){
                install(input);
            }
        });
    }

    if(document.readyState==="loading"){
        document.addEventListener("DOMContentLoaded",start);
    }else{
        start();
    }
})();
