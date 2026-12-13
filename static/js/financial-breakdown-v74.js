
(function(){
    "use strict";

    function number(value){
        const s = value.trim().replace(/,/g,"");
        if(!/^-?\d+(\.\d+)?$/.test(s)) return null;
        const n = Number(s);
        return Number.isFinite(n) ? n : null;
    }

    function enhance(table){

        if(table.dataset.iv74Ready) return;

        const rows = Array.from(table.rows);
        if(rows.length<3) return;

        const header = rows[0];
        const cells = Array.from(header.cells);

        const years = cells.slice(1).map((cell,i)=>({
            index:i+1,
            label:cell.textContent.trim()
        }));

        if(years.length<2 ||
           !years.every(y=>/^FY\s*20\d{2}$/i.test(y.label))) return;

        const year = y => Number(y.label.match(/20\d{2}/)[0]);

        if(new Set(years.map(year)).size!==years.length) return;

        years.sort((a,b)=>year(a)-year(b));

        const latest = years.at(-1);
        const previous = years.at(-2);

        if(year(latest)-year(previous)!==1) return;

        if(!rows.slice(1).every(r=>
            r.cells.length===cells.length &&
            Array.from(r.cells).every(c=>c.colSpan===1)
        )) return;

        if(!rows.slice(1).some(r=>
            /^(revenue|total income|pat|profit after tax|ebitda|net worth|borrowings|total borrowings|eps)$/i
            .test(r.cells[0].textContent.trim())
        )) return;

        table.dataset.iv74Ready = "1";

        const th = document.createElement("th");
        th.textContent = "YoY Change";
        th.title = previous.label+" to "+latest.label;
        th.className = "iv74-change";

        header.append(th);

        rows.slice(1).forEach(row=>{

            const label = row.cells[0].textContent.trim();

            const supported =
                /^(revenue|total income|pat|profit after tax|ebitda|net worth|borrowings|total borrowings|eps)$/i
                .test(label);

            const old = number(row.cells[previous.index].textContent);
            const current = number(row.cells[latest.index].textContent);

            const cell = document.createElement("td");
            cell.className = "iv74-change";

            if(!supported || old===null || current===null || old<=0){

                cell.textContent = "N/A";
                cell.style.opacity = ".55";

            }else{

                const growth = (current/old-1)*100;

                cell.textContent =
                    (growth>0?"+":"")+growth.toFixed(2)+"%";

                cell.style.color = "#d8b66c";

                cell.title =
                    previous.label+": "+old+" | "+
                    latest.label+": "+current;
            }

            row.append(cell);
        });

        const note = document.createElement("small");

        note.className = "iv74-note";

        note.textContent =
            "YoY: "+previous.label+" to "+latest.label+
            ". N/A where the prior value is non-positive or unavailable.";

        table.after(note);
    }

    let pending = false;

    function scan(){

        if(pending) return;
        pending = true;

        requestAnimationFrame(()=>{

            pending = false;

            const result = document.getElementById("resultBox");

            if(!result || !result.classList.contains("show")) return;

            result.querySelectorAll("table").forEach(enhance);
        });
    }

    function start(){

        const style = document.createElement("style");

        style.textContent = `
            #resultBox .iv74-change {
                text-align:right;
                font-weight:650;
                white-space:nowrap;
                font-variant-numeric:tabular-nums;
            }

            #resultBox .iv74-note {
                display:block;
                margin:8px 0 12px;
                font-size:11px;
                opacity:.7;
            }
        `;

        document.head.append(style);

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
