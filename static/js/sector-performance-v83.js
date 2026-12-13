
(function(){

    "use strict";

    function mount(){

        const explorer = document.getElementById(
            "iv7HistoricalExplorer"
        );

        if(!explorer || document.getElementById("iv83Sector")){
            return;
        }

        const root = document.createElement("div");
        root.id = "iv83Sector";

        root.innerHTML = `
            <div class="iv83-header">
                <h3>IPO Performance by Industry</h3>
                <small>Historical listing return analysis</small>
            </div>

            <div class="iv83-controls">

                <select id="iv83Year">
                    <option value="0">All years</option>
                </select>

                <select id="iv83Category">
                    <option value="all">All categories</option>
                    <option value="Mainboard">Mainboard</option>
                    <option value="SME">SME</option>
                </select>

                <select id="iv83Sort">
                    <option value="count">Record count</option>
                    <option value="average_return">Average return</option>
                    <option value="median_return">Median return</option>
                    <option value="positive_pct">Positive listings</option>
                    <option value="negative_pct">Negative listings</option>
                </select>

                <input id="iv83Search"
                    placeholder="Search sector..."
                    aria-label="Search sector">

            </div>

            <div id="iv83Status"></div>
            <div id="iv83Results"></div>

            <div class="iv83-legend">
                <span style="color:#34d399">Positive</span>
                <span style="color:#ef6464">Negative</span>
                <span style="color:#94a3b8">Flat</span>
            </div>

            <small class="iv83-note">
                Returns are calculated from issue price and
                recorded listing opening price.
                Historical records are not independently verified.
                Separate exchange records may represent the same IPO.
            </small>
        `;

        explorer.append(root);

        const year = root.querySelector("#iv83Year");
        const category = root.querySelector("#iv83Category");
        const sort = root.querySelector("#iv83Sort");
        const search = root.querySelector("#iv83Search");
        const results = root.querySelector("#iv83Results");
        const status = root.querySelector("#iv83Status");

        let data = null;
        let generation = 0;
        let controller = null;

        const pct = v => Number(v).toFixed(2)+"%";

        function render(){

            if(!data) return;

            const query = search.value.trim().toLowerCase();

            const rows = data.sectors
                .filter(r=>r.sector.toLowerCase().includes(query))
                .sort((a,b)=>b[sort.value]-a[sort.value]);

            results.replaceChildren();

            status.textContent =
                rows.length+" of "+data.sector_count+
                " sectors | "+
                data.total_records+" historical records";

            rows.forEach(r=>{

                const item = document.createElement("div");
                item.className = "iv83-row";

                item.innerHTML = `
                    <div class="iv83-name">
                        <strong></strong>
                        <small>${r.count} records</small>
                    </div>

                    <div class="iv83-metrics">

                        <div>
                            <small>Average return</small>
                            <strong>${pct(r.average_return)}</strong>
                        </div>

                        <div>
                            <small>Median return</small>
                            <strong>${pct(r.median_return)}</strong>
                        </div>

                        <div>
                            <small>Positive listings</small>
                            <strong>${pct(r.positive_pct)}</strong>
                        </div>

                        <div>
                            <small>Negative listings</small>
                            <strong>${pct(r.negative_pct)}</strong>
                        </div>

                    </div>

                    <div class="iv83-bar">
                        <span style="flex:${Number(r.positive_pct)};
                            background:#34d399"></span>
                        <span style="flex:${Number(r.negative_pct)};
                            background:#ef6464"></span>
                        <span style="flex:${Number(r.flat_pct)};
                            background:#64748b"></span>
                    </div>

                    ${r.small_sample?`
                        <small class="iv83-warning">
                            Limited sample: fewer than 10 records
                        </small>
                    `:""}
                `;

                item.querySelector(
                    ".iv83-name strong"
                ).textContent = r.sector;

                results.append(item);
            });

            if(!rows.length){
                results.textContent = "No matching sector records.";
            }
        }

        async function load(){

            const request = ++generation;

            if(controller) controller.abort();

            controller = new AbortController();

            const current = controller;

            const timer = setTimeout(
                ()=>current.abort(),20000
            );

            status.textContent = "Loading sector analytics...";

            try{

                const params = new URLSearchParams({
                    year:year.value,
                    category:category.value
                });

                const response = await fetch(
                    "/api/research/sector-performance?"+params,
                    {signal:current.signal}
                );

                if(!response.ok){
                    throw new Error("Sector data unavailable");
                }

                const payload = await response.json();

                if(request!==generation || !root.isConnected){
                    return;
                }

                data = payload;

                if(year.options.length===1){

                    data.available_years.forEach(value=>{

                        const option = document.createElement("option");

                        option.value = value;
                        option.textContent = value;

                        year.append(option);
                    });
                }

                render();

            }catch(e){

                if(request!==generation) return;

                status.textContent = "Unable to load sector analytics.";

                const retry = document.createElement("button");

                retry.textContent = "Retry";
                retry.onclick = load;

                status.append(" ",retry);

            }finally{
                clearTimeout(timer);
            }
        }

        year.onchange = load;
        category.onchange = load;
        sort.onchange = render;
        search.oninput = render;

        const observer = new IntersectionObserver(entries=>{

            if(entries.some(e=>e.isIntersecting)){
                observer.disconnect();
                load();
            }
        });

        observer.observe(root);
    }

    function start(){

        const style = document.createElement("style");

        style.textContent = `
            #iv83Sector {
                margin-top:24px;
                padding-top:20px;
                border-top:1px solid rgba(140,155,180,.2);
            }

            .iv83-header h3 {
                margin:0 0 6px;
                font-size:21px;
            }

            .iv83-header small,
            .iv83-note {
                opacity:.7;
                font-size:11px;
            }

            .iv83-controls {
                display:flex;
                flex-wrap:wrap;
                gap:8px;
                margin:16px 0;
            }

            .iv83-controls select,
            .iv83-controls input {
                padding:9px 12px;
                border-radius:9px;
                min-width:120px;
            }

            #iv83Status {
                font-size:12px;
                opacity:.75;
                margin-bottom:12px;
            }

            #iv83Results {
                display:grid;
                grid-template-columns:repeat(2,minmax(0,1fr));
                gap:12px;
            }

            .iv83-row {
                padding:15px;
                border:1px solid rgba(140,155,180,.16);
                background:rgba(140,155,180,.035);
                border-radius:14px;
            }

            .iv83-name {
                display:flex;
                justify-content:space-between;
                align-items:center;
                gap:10px;
                margin-bottom:15px;
            }

            .iv83-name strong {
                font-size:14px;
            }

            .iv83-name small {
                font-size:10px;
                opacity:.7;
                white-space:nowrap;
            }

            .iv83-metrics {
                display:grid;
                grid-template-columns:repeat(4,minmax(0,1fr));
                gap:8px;
            }

            .iv83-metrics small {
                display:block;
                font-size:10px;
                opacity:.7;
                margin-bottom:7px;
            }

            .iv83-metrics strong {
                font-size:17px;
                font-weight:650;
            }

            .iv83-metrics > div:first-child strong {
                color:#d8b66c;
            }

            .iv83-bar {
                display:flex;
                height:8px;
                overflow:hidden;
                border-radius:10px;
                margin-top:15px;
            }

            .iv83-warning {
                display:block;
                font-size:10px;
                color:#f59e0b;
                margin-top:8px;
            }

            .iv83-legend {
                display:flex;
                justify-content:center;
                gap:20px;
                font-size:11px;
                margin:15px 0;
            }

            @media(max-width:800px){

                #iv83Results {
                    grid-template-columns:1fr;
                }

                .iv83-metrics strong {
                    font-size:15px;
                }

                .iv83-controls input {
                    width:100%;
                }

                .iv83-controls select {
                    flex:1;
                    min-width:95px;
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
                mount();
            });

        }).observe(document.body,{
            childList:true,
            subtree:true
        });

        mount();
    }

    if(document.readyState==="loading"){
        document.addEventListener("DOMContentLoaded",start);
    }else{
        start();
    }

})();
