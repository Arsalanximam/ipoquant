
(function(){
    "use strict";

    const labels = {
        overall:"Overall",
        qib:"QIB",
        nii:"NII",
        ind:"IND", retail:"Retail"
    };

    const colors = {
        overall:"#d8b66c",
        qib:"#60a5fa",
        nii:"#a78bfa",
        ind:"#22d3ee", retail:"#34d399"
    };

    const installed = new WeakSet();

    const fmt = v =>
        v===null || v===undefined
        ? "N/A" : Number(v).toFixed(2)+"x";

    function timestamp(value){

        const s = String(value || "").replace(" ","T");

        return Date.parse(
            /Z$|[+-]\d{2}:\d{2}$/.test(s) ? s : s+"Z"
        );
    }

    function mount(host,company){

        if(installed.has(host)) return;
        installed.add(host);

        const root = document.createElement("div");
        root.className = "iv78-chart";

        host.after(root);

        let data = null;
        let selected = "overall";
        let range = 0;
        let loaded = false;
        let busy = false;

        function visible(){
            return root.isConnected &&
                root.getClientRects().length>0;
        }

        function render(){

            if(!data) return;

            root.replaceChildren();

            const cards = document.createElement("div");
            cards.className = "iv78-cards";

            Object.keys(labels).forEach(key=>{

                if(
                    key==="ind" &&
                    !data.summary.ind?.observations
                ) return;

                if(
                    key==="retail" &&
                    data.summary.ind?.observations &&
                    !data.summary.retail?.observations
                ) return;

                const s = data.summary[key] || {};

                const button = document.createElement("button");
                button.type = "button";
                button.className = "iv78-category";

                button.style.setProperty("--accent",colors[key]);

                if(selected===key){
                    button.classList.add("selected");
                }

                button.disabled = !s.observations;

                const title = document.createElement("small");
                title.textContent = labels[key];

                const value = document.createElement("strong");
                value.textContent = fmt(s.latest);

                const change = document.createElement("small");

                change.textContent = s.change==null
                    ? "No comparison"
                    : (s.change>0?"+":"")+fmt(s.change);

                button.append(title,value,change);

                const points = data.history
                    .filter(r=>r[key]!=null)
                    .map(r=>Number(r[key]));

                if(points.length>1){

                    const min = Math.min(...points);
                    const max = Math.max(...points);
                    const span = max-min || 1;

                    const coords = points.map((v,i)=>
                        (i/(points.length-1)*100)+","+
                        (min===max?15:27-(v-min)/span*24)
                    ).join(" ");

                    const spark = document.createElementNS(
                        "http://www.w3.org/2000/svg","svg"
                    );

                    spark.setAttribute("viewBox","0 0 100 30");

                    spark.innerHTML =
                        '<polyline points="'+coords+
                        '" fill="none" stroke="'+colors[key]+
                        '" stroke-width="1.8"/>';

                    button.append(spark);
                }

                button.onclick = ()=>{
                    selected = key;
                    render();
                };

                cards.append(button);
            });

            root.append(cards);

            const toolbar = document.createElement("div");
            toolbar.className = "iv78-toolbar";

            const headline = document.createElement("div");

            const caption = document.createElement("small");
            caption.textContent = labels[selected]+" Subscription";

            const reading = document.createElement("strong");
            reading.textContent = fmt(data.summary[selected]?.latest);
            reading.style.color = colors[selected];

            const detail = document.createElement("small");
            detail.textContent = "Latest recorded value";

            headline.append(caption,reading,detail);

            const controls = document.createElement("div");

            [[24,"1D"],[48,"2D"],[0,"All"]].forEach(([hours,label])=>{

                const button = document.createElement("button");

                button.textContent = label;
                button.type = "button";

                if(range===hours){
                    button.classList.add("selected");
                }

                button.onclick = ()=>{
                    range = hours;
                    render();
                };

                controls.append(button);
            });

            toolbar.append(headline,controls);
            root.append(toolbar);

            let points = data.history.map(r=>({
                t:timestamp(r.timestamp),
                v:r[selected]==null ? null : Number(r[selected])
            })).filter(r=>Number.isFinite(r.t));

            points.sort((a,b)=>a.t-b.t);

            if(range && points.length){

                const end = points.at(-1).t;

                points = points.filter(r=>
                    r.t>=end-range*3600000
                );
            }

            const valid = points.filter(r=>
                r.v!==null && Number.isFinite(r.v)
            );

            if(!valid.length){

                const empty = document.createElement("p");
                empty.textContent = "No observations in this period.";
                root.append(empty);
                return;
            }

            const W = 760;
            const H = 280;

            const L = 60;
            const R = 735;
            const T = 18;
            const B = 235;

            const first = points[0].t;
            const last = points.at(-1).t;

            const max = Math.max(
                1,
                Math.max(...valid.map(p=>p.v))*1.15
            );

            const x = t => last===first
                ? (L+R)/2
                : L+(t-first)/(last-first)*(R-L);

            const y = v => B-v/max*(B-T);

            const color = colors[selected];

            let markup = `
                <defs>
                    <linearGradient id="iv78Gradient"
                        x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"
                            stop-color="${color}"
                            stop-opacity=".35"/>
                        <stop offset="100%"
                            stop-color="${color}"
                            stop-opacity=".015"/>
                    </linearGradient>
                </defs>
            `;

            for(let i=0;i<=4;i++){

                const value = max*i/4;
                const py = y(value);

                markup += `
                    <line x1="${L}" x2="${R}"
                        y1="${py}" y2="${py}"
                        stroke="#8492a6"
                        stroke-opacity=".16"
                        stroke-dasharray="4 5"/>
                    <text x="${L-10}" y="${py+4}"
                        text-anchor="end"
                        fill="#94a3b8" font-size="11">
                        ${value.toFixed(2)}x
                    </text>
                `;
            }

            const segments = [];
            let segment = [];

            points.forEach(p=>{

                if(p.v===null || !Number.isFinite(p.v)){
                    if(segment.length) segments.push(segment);
                    segment = [];
                }else{
                    segment.push(p);
                }
            });

            if(segment.length) segments.push(segment);

            segments.forEach(rows=>{

                const coords = rows.map(p=>
                    x(p.t)+","+y(p.v)
                ).join(" ");

                if(rows.length>1){

                    markup += `
                        <polygon
                            points="${x(rows[0].t)},${B}
                            ${coords}
                            ${x(rows.at(-1).t)},${B}"
                            fill="url(#iv78Gradient)"/>

                        <polyline points="${coords}"
                            fill="none"
                            stroke="${color}"
                            stroke-width="2.7"
                            stroke-linejoin="round"/>
                    `;

                }else{

                    markup += `
                        <circle cx="${x(rows[0].t)}"
                            cy="${y(rows[0].v)}"
                            r="4" fill="${color}"/>
                    `;
                }
            });

            const dateLabel = t =>
                new Date(t).toLocaleDateString("en-IN",{
                    day:"numeric",month:"short",
                    timeZone:"Asia/Kolkata"
                });

            markup += `
                <text x="${L}" y="260"
                    font-size="11" fill="#94a3b8">
                    ${dateLabel(first)}
                </text>
                <text x="${R}" y="260"
                    text-anchor="end"
                    font-size="11" fill="#94a3b8">
                    ${dateLabel(last)}
                </text>

                <line id="iv78Crosshair"
                    y1="${T}" y2="${B}"
                    stroke="${color}"
                    stroke-dasharray="4 4"/>

                <circle id="iv78Point"
                    r="5" fill="${color}"
                    stroke="#111722"
                    stroke-width="2"/>
            `;

            const svg = document.createElementNS(
                "http://www.w3.org/2000/svg","svg"
            );

            svg.setAttribute("viewBox",`0 0 ${W} ${H}`);
            svg.setAttribute("class","iv78-main-chart");
            svg.innerHTML = markup;

            function show(p){

                const line = svg.querySelector("#iv78Crosshair");
                const dot = svg.querySelector("#iv78Point");

                line.setAttribute("x1",x(p.t));
                line.setAttribute("x2",x(p.t));

                dot.setAttribute("cx",x(p.t));
                dot.setAttribute("cy",y(p.v));

                reading.textContent = fmt(p.v);

                detail.textContent = new Date(p.t)
                    .toLocaleString("en-IN",{
                        timeZone:"Asia/Kolkata"
                    })+" IST";
            }

            svg.addEventListener("pointermove",e=>{

                const rect = svg.getBoundingClientRect();

                const px = (e.clientX-rect.left)/rect.width*W;

                const nearest = valid.reduce((a,b)=>
                    Math.abs(x(a.t)-px)<Math.abs(x(b.t)-px)
                        ? a : b
                );

                show(nearest);
            });

            svg.addEventListener("pointerleave",()=>{
                show(valid.at(-1));
            });

            root.append(svg);
            show(valid.at(-1));

            const note = document.createElement("small");
            note.className = "iv78-note";

            note.textContent =
                valid.length+" recorded observations. "+
                "Time shown in IST. Stored values may include "+
                "historical carry-forward data.";

            root.append(note);
        }

        async function load(){

            if(loaded || busy || !visible()) return;

            busy = true;

            const controller = new AbortController();
            const timer = setTimeout(()=>controller.abort(),20000);

            root.textContent = "Loading subscription analytics...";

            try{

                const response = await fetch(
                    "/api/ipo/"+encodeURIComponent(company)+
                    "/subscription-trends",
                    {signal:controller.signal}
                );

                if(!response.ok) throw new Error("Unavailable");

                const result = await response.json();

                if(!root.isConnected) return;

                if(!result.snapshot_count){

                    root.textContent =
                        "Historical subscription records unavailable.";

                    loaded = true;
                    return;
                }

                data = result;

                selected = Object.keys(labels).find(key=>
                    data.summary[key]?.observations>0
                ) || "overall";

                render();

                host.hidden = true;
                host.style.display = "none";

                loaded = true;

            }catch(e){

                root.replaceChildren();

                const retry = document.createElement("button");
                retry.textContent = "Retry subscription analytics";
                retry.onclick = load;

                root.append(retry);

            }finally{
                clearTimeout(timer);
                busy = false;
            }
        }

        const observer = new IntersectionObserver(entries=>{

            if(entries.some(e=>e.isIntersecting)){
                load();
            }
        });

        observer.observe(root);
    }

    function start(){

        const style = document.createElement("style");

        style.textContent = `
            .iv78-chart {
                padding:16px 0 4px;
                min-height:30px;
            }

            .iv78-cards {
                display:grid;
                grid-template-columns:repeat(4,minmax(0,1fr));
                gap:10px;
            }

            .iv78-category {
                text-align:left;
                padding:13px;
                border-radius:13px;
                background:rgba(130,145,170,.07);
                border:1px solid rgba(130,145,170,.18);
                color:inherit;
                cursor:pointer;
            }

            .iv78-category.selected {
                border-color:var(--accent);
            }

            .iv78-category:disabled {
                opacity:.5;
                cursor:default;
            }

            .iv78-category small,
            .iv78-toolbar small {
                display:block;
                font-size:11px;
                opacity:.75;
            }

            .iv78-category strong {
                display:block;
                color:var(--accent);
                font-size:22px;
                margin:7px 0;
            }

            .iv78-category svg {
                width:100%;
                height:30px;
                margin-top:7px;
            }

            .iv78-toolbar {
                display:flex;
                justify-content:space-between;
                align-items:center;
                gap:10px;
                margin:22px 0 8px;
            }

            .iv78-toolbar strong {
                display:block;
                font-size:30px;
                margin:5px 0;
            }

            .iv78-toolbar button {
                padding:7px 12px;
                border-radius:8px;
                margin-left:4px;
            }

            .iv78-toolbar button.selected {
                color:#d8b66c;
                border-color:#d8b66c;
            }

            .iv78-main-chart {
                width:100%;
                display:block;
                cursor:crosshair;
            }

            .iv78-note {
                font-size:11px;
                opacity:.65;
            }

            @media(max-width:800px){

                .iv78-cards {
                    grid-template-columns:repeat(2,minmax(0,1fr));
                    gap:7px;
                }

                .iv78-category {
                    padding:10px;
                }

                .iv78-category strong {
                    font-size:19px;
                }

                .iv78-toolbar strong {
                    font-size:24px;
                }
            }
        `;

        document.head.append(style);

        let pending = false;

        function scan(){

            if(pending) return;
            pending = true;

            requestAnimationFrame(()=>{

                pending = false;

                const result = document.getElementById("resultBox");

                if(!result?.classList.contains("show")) return;

                const host = result.querySelector(
                    "#subscriptionHistoryChart"
                );

                const company = result.querySelector(
                    "#iv78CompanyIdentity"
                )?.dataset.company;

                if(host && company){
                    mount(host,company);
                }
            });
        }

        new MutationObserver(scan).observe(document.body,{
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
