
(function(){

    "use strict";

    function enhance(table){

        if(table.dataset.iv82Ready) return;

        const headers = Array.from(
            table.querySelectorAll("thead th")
        ).map(th=>th.textContent.trim().toLowerCase());

        const estimated = headers.findIndex(h=>
            /gmp|estimated|expected/.test(h) &&
            /%|premium|return/.test(h)
        );

        const actual = headers.findIndex(h=>
            /actual|listing return|listing gain/.test(h)
        );

        if(estimated<0 || actual<0 || estimated===actual){
            return;
        }

        const body = table.tBodies[0];

        if(!body || !body.rows.length) return;

        const rows = Array.from(body.rows);

        function numeric(text){

            const s = text.trim().replace(/,/g,"");

            if(!/^[+-]?\d+(?:\.\d+)?\s*%?$/.test(s)){
                return null;
            }

            return Number(s.replace("%",""));
        }

        const records = rows.map(row=>{

            const e = numeric(
                row.cells[estimated]?.textContent || ""
            );

            const a = numeric(
                row.cells[actual]?.textContent || ""
            );

            return {
                row,
                error:e===null || a===null ? null : e-a
            };
        });

        if(!records.some(r=>r.error!==null)) return;

        table.dataset.iv82Ready = "1";

        const heading = document.createElement("th");
        heading.textContent = "Estimate Error (pp)";

        table.tHead.rows[0].append(heading);

        records.forEach(record=>{

            const cell = document.createElement("td");

            if(record.error===null){

                cell.textContent = "N/A";

            }else{

                const value = record.error;

                cell.textContent =
                    (value>0?"+":"")+value.toFixed(2);

                cell.style.color = value>0
                    ? "#f59e0b"
                    : value<0
                    ? "#60a5fa"
                    : "inherit";
            }

            record.row.append(cell);
        });

        const toolbar = document.createElement("div");
        toolbar.className = "iv82-toolbar";

        const search = document.createElement("input");
        search.placeholder = "Search company...";
        search.setAttribute("aria-label","Search historical company");

        const filter = document.createElement("select");

        [
            ["all","All estimates"],
            ["over","Overestimated"],
            ["under","Underestimated"],
            ["exact","Exact match"]
        ].forEach(([value,label])=>{

            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            filter.append(option);
        });

        const sort = document.createElement("select");

        [
            ["original","Original order"],
            ["largest","Largest absolute error"],
            ["smallest","Smallest absolute error"]
        ].forEach(([value,label])=>{

            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            sort.append(option);
        });

        const status = document.createElement("small");

        function update(){

            const query = search.value.trim().toLowerCase();
            const ordered = records.slice();

            if(sort.value!=="original"){

                ordered.sort((a,b)=>{

                    if(a.error===null) return b.error===null?0:1;
                    if(b.error===null) return -1;

                    return sort.value==="largest"
                        ? Math.abs(b.error)-Math.abs(a.error)
                        : Math.abs(a.error)-Math.abs(b.error);
                });
            }

            let count = 0;

            ordered.forEach(record=>{

                const error = record.error;

                const match =
                    filter.value==="all" ||
                    (filter.value==="over" && error!==null && error>0) ||
                    (filter.value==="under" && error!==null && error<0) ||
                    (filter.value==="exact" && error===0);

                const visible = match &&
                    record.row.textContent.toLowerCase().includes(query);

                record.row.hidden = !visible;

                if(visible) count++;

                body.append(record.row);
            });

            status.textContent =
                count+" of "+records.length+" displayed records";
        }

        search.addEventListener("input",update);
        filter.addEventListener("change",update);
        sort.addEventListener("change",update);

        toolbar.append(search,filter,sort,status);

        const note = document.createElement("p");

        note.className = "iv82-note";

        note.textContent =
            "Error = estimated premium minus actual return. "+
            "Positive means overestimated; negative means underestimated. "+
            "Historical estimates are not guarantees of future returns.";

        table.before(toolbar,note);

        update();
    }

    function scan(){

        [
            "#iv62Terminal",
            "#iv58Intelligence",
            "#historicalIntelligence",
            "#iv7HistoricalExplorer"
        ].forEach(selector=>{

            const root = document.querySelector(selector);

            if(!root) return;

            root.querySelectorAll("table").forEach(enhance);
        });
    }

    function start(){

        const style = document.createElement("style");

        style.textContent = `
            .iv82-toolbar {
                display:flex;
                flex-wrap:wrap;
                align-items:center;
                gap:9px;
                margin:14px 0 8px;
            }

            .iv82-toolbar input,
            .iv82-toolbar select {
                min-width:130px;
                padding:9px 12px;
                border-radius:9px;
            }

            .iv82-toolbar small,
            .iv82-note {
                font-size:11px;
                opacity:.7;
            }

            table[data-iv82-ready] tr[hidden] {
                display:none!important;
            }

            @media(max-width:800px){
                .iv82-toolbar input {
                    width:100%;
                }

                .iv82-toolbar select {
                    flex:1;
                    min-width:110px;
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
