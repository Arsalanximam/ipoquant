
(function(){
    "use strict";

    function start(){

        if(document.getElementById("iv77Distribution")) return;

        const explorer = document.getElementById("iv7HistoricalExplorer");

        if(!explorer) return;

        const root = document.createElement("section");

        root.id = "iv77Distribution";
        root.className = "card iv8-workspace-hidden";
        root.dataset.iv8Workspace = "historical";

        root.innerHTML = `
            <div class="iv77-header">
                <h2>Historical Market Performance</h2>
                <div class="iv77-filters">
                    <select id="iv77Year" aria-label="Year">
                        <option value="0">All years</option>
                    </select>
                    <select id="iv77Category" aria-label="Category">
                        <option value="all">All IPOs</option>
                        <option value="mainboard">Mainboard</option>
                        <option value="sme">SME</option>
                    </select>
                    <button id="iv77Refresh">Refresh</button>
                </div>
            </div>

            <div id="iv77Status"></div>
            <div id="iv77Metrics" class="iv77-metrics"></div>

            <h3>Listing Return Distribution</h3>
            <div id="iv77Chart"></div>

            <h3>Annual Performance</h3>
            <div class="iv77-scroll">
                <table>
                    <thead>
                        <tr>
                            <th>Year</th>
                            <th>IPOs</th>
                            <th>Average</th>
                            <th>Median</th>
                            <th>Positive</th>
                            <th>Negative</th>
                            <th>Flat</th>
                        </tr>
                    </thead>
                    <tbody id="iv77Annual"></tbody>
                </table>
            </div>

            <small>
                Based on stored listing opening prices.
                Source records are not independently verified.
                Historical returns are not future predictions.
            </small>
        `;

        explorer.before(root);

        const style = document.createElement("style");

        style.textContent = `
            #iv77Distribution {
                padding:20px;
                margin:16px 0;
                border-radius:18px;
            }

            .iv77-header {
                display:flex;
                justify-content:space-between;
                align-items:center;
                flex-wrap:wrap;
                gap:12px;
            }

            .iv77-filters {
                display:flex;
                flex-wrap:wrap;
                gap:8px;
            }

            .iv77-filters select,
            .iv77-filters button {
                padding:9px 12px;
                border-radius:9px;
            }

            #iv77Status {
                font-size:12px;
                opacity:.7;
                margin:10px 0;
            }

            .iv77-metrics {
                display:grid;
                grid-template-columns:repeat(6,minmax(0,1fr));
                gap:10px;
                margin:15px 0 22px;
            }

            .iv77-metric {
                padding:14px;
                border:1px solid rgba(150,165,190,.15);
                border-radius:12px;
                background:rgba(130,145,170,.06);
            }

            .iv77-metric small {
                display:block;
                opacity:.7;
            }

            .iv77-metric strong {
                display:block;
                font-size:21px;
                margin-top:8px;
                color:#d8b66c;
            }

            .iv77-bar-row {
                display:grid;
                grid-template-columns:130px 1fr 50px;
                align-items:center;
                gap:12px;
                margin:12px 0;
                font-size:12px;
            }

            .iv77-track {
                height:19px;
                border-radius:5px;
                overflow:hidden;
                background:rgba(130,145,170,.12);
            }

            .iv77-bar {
                height:100%;
                border-radius:5px;
            }

            .iv77-scroll {
                overflow-x:auto;
                margin:12px 0;
            }

            .iv77-scroll table {
                width:100%;
                border-collapse:collapse;
                white-space:nowrap;
            }

            .iv77-scroll td,
            .iv77-scroll th {
                padding:11px;
                border-bottom:1px solid rgba(150,165,190,.14);
                text-align:right;
            }

            .iv77-scroll th {
                color:#d8b66c;
            }

            @media(max-width:800px){

                #iv77Distribution {
                    padding:12px;
                }

                .iv77-metrics {
                    grid-template-columns:repeat(3,minmax(0,1fr));
                    gap:6px;
                }

                .iv77-metric {
                    padding:9px;
                }

                .iv77-metric strong {
                    font-size:16px;
                }

                .iv77-bar-row {
                    grid-template-columns:100px 1fr 35px;
                    gap:7px;
                    font-size:10px;
                }
            }
        `;

        document.head.append(style);

        const $ = id => root.querySelector("#"+id);

        const fmt = v =>
            v===null || v===undefined ? "N/A" :
            Number(v).toFixed(2)+"%";

        let controller = null;
        let generation = 0;
        let loaded = false;
        let busy = false;

        async function load(){

            controller?.abort();

            const request = new AbortController();
            controller = request;

            const token = ++generation;
            busy = true;

            const timer = setTimeout(()=>request.abort(),20000);

            $("iv77Status").textContent = "Loading historical data...";

            const year = $("iv77Year").value;
            const category = $("iv77Category").value;

            try{

                const params = new URLSearchParams({year,category});

                const response = await fetch(
                    "/api/research/return-distribution?"+params,
                    {signal:request.signal}
                );

                if(!response.ok){
                    throw new Error("HTTP "+response.status);
                }

                const data = await response.json();

                if(token!==generation) return;

                const select = $("iv77Year");

                select.replaceChildren(new Option("All years","0"));

                data.available_years.forEach(y=>{
                    select.add(new Option(y,y));
                });

                select.value = year;

                const s = data.summary;

                const metrics = [
                    ["Total IPOs",s.count],
                    ["Average",fmt(s.average)],
                    ["Median",fmt(s.median)],
                    ["Positive",s.positive],
                    ["Negative",s.negative],
                    ["Flat",s.flat]
                ];

                $("iv77Metrics").replaceChildren();

                metrics.forEach(([label,value])=>{

                    const card = document.createElement("div");
                    card.className = "iv77-metric";

                    const title = document.createElement("small");
                    title.textContent = label;

                    const val = document.createElement("strong");
                    val.textContent = value;

                    card.append(title,val);
                    $("iv77Metrics").append(card);
                });

                const chart = $("iv77Chart");
                chart.replaceChildren();

                data.distribution.forEach((r,i)=>{

                    const row = document.createElement("div");
                    row.className = "iv77-bar-row";

                    const label = document.createElement("span");
                    label.textContent = r.range;

                    const track = document.createElement("div");
                    track.className = "iv77-track";

                    const bar = document.createElement("div");
                    bar.className = "iv77-bar";

                    const pct = s.count ? r.count/s.count*100 : 0;

                    bar.style.width = pct+"%";
                    bar.style.background =
                        i<3 ? "#b95757" : "#329b78";

                    if(i===3) bar.style.background = "#87949f";

                    bar.title = r.count+" IPOs | "+pct.toFixed(2)+"%";

                    track.append(bar);

                    const count = document.createElement("strong");
                    count.textContent = r.count;

                    row.append(label,track,count);
                    chart.append(row);
                });

                const annual = $("iv77Annual");
                annual.replaceChildren();

                data.annual.slice().reverse().forEach(r=>{

                    const tr = document.createElement("tr");

                    [
                        r.year,r.count,
                        fmt(r.average),fmt(r.median),
                        r.positive,r.negative,r.flat
                    ].forEach(value=>{

                        const td = document.createElement("td");
                        td.textContent = value;
                        tr.append(td);
                    });

                    annual.append(tr);
                });

                $("iv77Status").textContent =
                    s.count+" listing records in selected filters. "+
                    "Annual table covers all years in selected category.";

                loaded = true;

            }catch(e){

                if(token!==generation) return;

                $("iv77Metrics").replaceChildren();
                $("iv77Chart").replaceChildren();
                $("iv77Annual").replaceChildren();

                $("iv77Status").textContent =
                    "Historical data unavailable. Use Refresh to retry.";

            }finally{

                clearTimeout(timer);

                if(token===generation) busy = false;
            }
        }

        $("iv77Year").onchange = load;
        $("iv77Category").onchange = load;
        $("iv77Refresh").onclick = load;

        function visible(){
            return root.getClientRects().length>0;
        }

        new MutationObserver(()=>{
            if(visible() && !loaded && !busy){
                load();
            }
        }).observe(root,{
            attributes:true,
            attributeFilter:["class","style"]
        });

        window.IPOVerdictWorkspace?.refresh();

        if(visible()) load();
    }

    if(document.readyState==="loading"){
        document.addEventListener("DOMContentLoaded",start);
    }else{
        start();
    }

    setTimeout(start,1000);
    setTimeout(start,3000);

})();
