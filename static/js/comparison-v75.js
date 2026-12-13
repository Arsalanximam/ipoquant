
(function(){
    "use strict";

    function scan(){

        const root = document.getElementById("ipoComparison");

        if(!root) return;

        root.classList.add("iv75-comparison");

        root.querySelectorAll("table").forEach(table=>{

            if(table.dataset.iv75Ready) return;

            if(table.rows.length<2) return;

            table.dataset.iv75Ready = "1";
            table.classList.add("iv75-table");

            const parent = table.parentElement;

            if(parent && parent.children.length===1){
                parent.classList.add("iv75-scroll");
            }else{
                const wrapper = document.createElement("div");
                wrapper.className = "iv75-scroll";

                table.before(wrapper);
                wrapper.append(table);
            }

            Array.from(table.rows).forEach(row=>{

                Array.from(row.cells).forEach(cell=>{

                    const value = cell.textContent.trim();

                    if(/^(N\/A|Not available|Unavailable|--)$/i.test(value)){
                        cell.classList.add("iv75-missing");
                    }

                    if(/^-?\d[\d,]*(\.\d+)?(%|x)?$/.test(value)){
                        cell.classList.add("iv75-number");
                    }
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

        new MutationObserver(schedule).observe(document.body,{
            childList:true,
            subtree:true
        });

        schedule();
    }

    if(document.readyState==="loading"){
        document.addEventListener("DOMContentLoaded",start);
    }else{
        start();
    }
})();
