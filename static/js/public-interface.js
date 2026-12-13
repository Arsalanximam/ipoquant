
(function(){

    function updateLabels(){

        const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT
        );

        let node;

        while(node = walker.nextNode()){

            const value = node.nodeValue.trim();

            if(value.toUpperCase()==="LIVE DATA"){

                node.nodeValue = "PUBLISHED DATA";

                const parent = node.parentElement;

                if(parent){

                    parent.style.color = "#d8b66c";
                    parent.style.animation = "none";
                }
            }

            if(value==="Data freshness unavailable"){

                node.nodeValue = "Published market snapshot";
            }
        }
    }

    function start(){

        updateLabels();

        let scheduled = false;

        const observer = new MutationObserver(()=>{

            if(scheduled) return;

            scheduled = true;

            requestAnimationFrame(()=>{

                scheduled = false;
                updateLabels();
            });
        });

        observer.observe(document.body,{
            childList:true,
            subtree:true,
            characterData:true
        });
    }

    if(document.readyState==="loading"){

        document.addEventListener(
            "DOMContentLoaded",start
        );

    }else{

        start();
    }

})();
