
(function(){
    "use strict";

    function start(){

        if(document.getElementById("iv71Heatmap")) return;

        const wrap = document.querySelector(".wrap");
        if(!wrap) return;

        const root = document.createElement("section");
        root.id = "iv71Heatmap";
        root.className = "card iv8-workspace-hidden";
        root.dataset.iv8Workspace = "market";

        root.innerHTML = `
            <div class="iv71-head">
                <h2>IPO Market Heatmap</h2>
                <select id="iv71Filter">
                    <option value="all">All IPOs</option>
                    <option value="positive">Positive GMP</option>
                    <option value="negative">Negative GMP</option>
                    <option value="flat">Zero GMP</option>
                </select>
            </div>
            <div id="iv71Grid"></div>
            <small id="iv71Status">Loading market data...</small>
        `;

        const footer = wrap.querySelector(".developed-by");

        if(footer && footer.parentElement===wrap){
            footer.before(root);
        }else{
            wrap.append(root);
        }

        const style = document.createElement("style");

        style.textContent = `
            #iv72Details {
                margin-top:14px;
                padding:18px;
                border:1px solid rgba(216,182,108,.25);
                border-radius:14px;
                background:rgba(130,145,170,.05);
            }

            #iv72Details h3 {
                margin:0 0 15px;
                font-size:19px;
                color:#d8b66c;
            }

            .iv72-details-grid {
                display:grid;
                grid-template-columns:repeat(4,minmax(0,1fr));
                gap:10px;
            }

            .iv72-details-grid > div {
                padding:12px;
                border-radius:9px;
                background:rgba(130,145,170,.07);
            }

            .iv72-details-grid strong {
                display:block;
                margin-top:7px;
                font-size:16px;
                overflow-wrap:anywhere;
            }

            #iv72Details button {
                margin-top:14px;
                padding:8px 14px;
                border-radius:8px;
            }

            .iv71-tile:hover {
                filter:brightness(1.15);
            }

            @media(max-width:800px){
                .iv72-details-grid {
                    grid-template-columns:repeat(2,minmax(0,1fr));
                }
                .iv72-details-grid strong {
                    font-size:13px;
                }
            }

            #iv71Heatmap {
                padding:18px;
                border-radius:18px;
            }
            .iv71-head {
                display:flex;
                align-items:center;
                justify-content:space-between;
                gap:10px;
                margin-bottom:14px;
            }
            .iv71-head h2 {
                font-size:20px;
                margin:0;
            }
            #iv71Grid {
                display:grid;
                grid-template-columns:repeat(5,minmax(0,1fr));
                gap:6px;
            }
            .iv71-tile {
                padding:15px 10px;
                border-radius:9px;
                min-width:0;
                color:#f1f5f9;
                border:1px solid rgba(255,255,255,.08);
            }
            .iv71-tile strong {
                display:block;
                font-size:24px;
                margin-top:8px;
                font-variant-numeric:tabular-nums;
            }
            .iv71-tile span {
                display:block;
                font-size:12px;
                overflow:hidden;
                text-overflow:ellipsis;
                white-space:nowrap;
            }
            #iv71Status {
                display:block;
                margin-top:12px;
                opacity:.7;
            }
            @media(max-width:800px){
                #iv71Grid {
                    grid-template-columns:repeat(3,minmax(0,1fr));
                }
                .iv71-tile {padding:10px 7px;}
                .iv71-tile strong {font-size:18px;}
                .iv71-head h2 {font-size:16px;}
            }
        `;

        document.head.append(style);

        let rows = [];
        let busy = false;
        let lastLoaded = 0;

        const grid = root.querySelector("#iv71Grid");
        const filter = root.querySelector("#iv71Filter");
        const status = root.querySelector("#iv71Status");

        function render(){

            root.querySelector("#iv72Details")?.remove();
            grid.replaceChildren();

            const visible = rows.filter(r=>{
                if(filter.value==="positive") return r.value>0;
                if(filter.value==="negative") return r.value<0;
                if(filter.value==="flat") return r.value===0;
                return true;
            });

            visible.forEach(r=>{

                const tile = document.createElement("div");
                tile.className = "iv71-tile";

                const v = r.value;

                tile.style.background = v===null ? "#303641" :
                    v>0 ? `rgba(20,140,95,${.18+Math.min(v/40,.65)})` :
                    v<0 ? `rgba(190,55,65,${.18+Math.min(Math.abs(v)/40,.65)})` :
                    "#303641";

                const name = document.createElement("span");
                name.textContent = r.company;
                name.title = r.company;

                const value = document.createElement("strong");

                value.textContent = v===null ? "N/A" :
                    (v>0?"+":"")+v.toFixed(2)+"%";

                value.style.color = v>0 ? "#83e5b4" :
                    v<0 ? "#ffaaaa" : "#d1d5db";

                
                // V72 HEATMAP DETAILS

                tile.tabIndex = 0;
                tile.setAttribute("role","button");
                tile.setAttribute("aria-label","View "+r.company);
                tile.style.cursor = "pointer";

                function openDetails(){

                    let panel = root.querySelector("#iv72Details");

                    if(!panel){
                        panel = document.createElement("div");
                        panel.id = "iv72Details";
                        grid.after(panel);
                    }

                    grid.querySelectorAll(".iv71-tile").forEach(t=>{
                        t.style.outline = "";
                        t.setAttribute("aria-pressed","false");
                    });

                    tile.style.outline = "2px solid #d8b66c";
                    tile.setAttribute("aria-pressed","true");

                    const raw = r.raw;

                    const fmt = (v,suffix="") =>
                        v===null || v===undefined || v===""
                        ? "N/A" : String(v)+suffix;

                    panel.replaceChildren();

                    const heading = document.createElement("h3");
                    heading.textContent = r.company;

                    const details = document.createElement("div");
                    details.className = "iv72-details-grid";

                    const fields = [
                        ["Issue Price",fmt(raw.price)],
                        ["GMP",fmt(raw.gmp_value)],
                        ["GMP Percentage",fmt(r.value,"%")],
                        ["Overall Subscription",fmt(raw.sub_overall,"x")],
                        ["QIB Subscription",fmt(raw.sub_qib,"x")],
                        ["NII Subscription",fmt(raw.sub_nii,"x")],
                        ...(raw.sub_ind!=null
                            ? [["IND Subscription",fmt(raw.sub_ind,"x")]]
                            : []),
                        ...(raw.sub_ind==null || raw.sub_retail!=null
                            ? [["Retail Subscription",fmt(raw.sub_retail,"x")]]
                            : []),
                        ["Lot Size",fmt(raw.lot_size)],
                        ["Opening Date",fmt(raw.open_date)],
                        ["Closing Date",fmt(raw.close_date)],
                        ["Allotment Date",fmt(raw.allotment_date)],
                        ["Listing Date",fmt(raw.listing_date)]
                    ];

                    fields.forEach(([label,val])=>{

                        const cell = document.createElement("div");
                        const title = document.createElement("small");
                        const value = document.createElement("strong");

                        title.textContent = label;
                        value.textContent = val;

                        cell.append(title,value);
                        details.append(cell);
                    });

                    const close = document.createElement("button");
                    close.textContent = "Close details";
                    close.onclick = ()=>{
                        panel.remove();
                        tile.style.outline = "";
                        tile.setAttribute("aria-pressed","false");
                    };

                    panel.append(heading,details,close);
                }

                tile.onclick = openDetails;

                tile.onkeydown = e=>{
                    if(e.key==="Enter" || e.key===" "){
                        e.preventDefault();
                        openDetails();
                    }
                };

                tile.append(name,value);

                grid.append(tile);
            });

            if(!visible.length){
                grid.textContent = "No matching IPO records.";
            }
        }

        async function load(){

            if(busy || document.hidden ||
               root.classList.contains("iv8-workspace-hidden")) return;

            if(Date.now()-lastLoaded<60000) return;

            busy = true;

            const controller = new AbortController();
            const timeout = setTimeout(()=>controller.abort(),20000);

            try{

                const response = await fetch("/api/ipos",{
                    signal:controller.signal
                });

                if(!response.ok) throw new Error("HTTP "+response.status);

                const data = await response.json();
                const list = Array.isArray(data) ? data : data.ipos;

                if(!Array.isArray(list)) throw new Error("Invalid data");

                rows = list.map(r=>{

                    const raw = r.gmp_pct;

                    const value = raw===null || raw===undefined ||
                        raw==="" || !Number.isFinite(Number(raw))
                        ? null : Number(raw);

                    return {
                        company:String(r.company || "Unknown")
                            .replace(/\s+IPO(?:\s+[OCU])?$/i,""),
                        value:value,
                        raw:r
                    };
                });

                render();

                lastLoaded = Date.now();

                status.textContent = rows.length+
                    " tracked IPOs | Loaded "+
                    new Date().toLocaleTimeString()+
                    " | Unofficial GMP data";

            }catch(e){
                status.textContent = "Refresh failed. Displayed data may be stale.";
            }finally{
                clearTimeout(timeout);
                busy = false;
            }
        }

        filter.onchange = render;

        new MutationObserver(load).observe(root,{
            attributes:true,
            attributeFilter:["class"]
        });

        document.addEventListener("visibilitychange", load);
        setInterval(load,60000);

        window.IPOVerdictWorkspace?.refresh();
        load();
    }

    if(document.readyState==="loading"){
        document.addEventListener("DOMContentLoaded",start);
    }else{
        start();
    }
})();
