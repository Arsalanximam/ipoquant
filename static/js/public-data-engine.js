
(function(){

    "use strict";

    const originalFetch = window.fetch.bind(window);

    const stats = {
        served:0,
        unavailable:0,
        blocked:0
    };

    const manifestPromise = originalFetch(
        "/data/manifest.json",
        {cache:"no-cache"}
    ).then(response=>{

        if(!response.ok){
            throw new Error("Public data manifest unavailable");
        }

        return response.json();
    });

    function normalize(path){

        try{
            return decodeURIComponent(path)
                .trim().toLowerCase();
        }catch{
            return path.toLowerCase();
        }
    }

    function unavailable(path){

        stats.unavailable++;

        return new Response(
            JSON.stringify({
                available:false,
                status:"unavailable",
                detail:"Not available in published snapshot",
                endpoint:path
            }),
            {
                status:404,
                headers:{
                    "Content-Type":"application/json"
                }
            }
        );
    }

    window.fetch = async function(input,options){

        const raw = typeof input==="string"
            ? input
            : input instanceof URL
                ? input.href
                : input.url;

        const url = new URL(raw,location.href);

        if(!url.pathname.startsWith("/api/")){
            return originalFetch(input,options);
        }

        if(url.origin!==location.origin){

            stats.blocked++;

            return unavailable(url.pathname);
        }

        const method = (
            options?.method || input?.method || "GET"
        ).toUpperCase();

        if(method!=="GET"){

            stats.blocked++;

            return unavailable(url.pathname);
        }

        const manifest = await manifestPromise;

        const routes = manifest.endpoints || {};

        let file = routes[url.pathname];

        if(!file){

            const match = Object.keys(routes).find(
                key=>normalize(key)===
                    normalize(url.pathname)
            );

            if(match) file = routes[match];
        }

        if(!file){
            return unavailable(url.pathname);
        }

        if(url.search){

            const params = url.searchParams;

            const defaults = {
                year:["0","all",""],
                category:["all",""],
                search:[""],
                limit:["5000",""],
                company:[""]
            };

            for(const [key,value] of params){

                if(!defaults[key]?.includes(value)){

                    return unavailable(
                        url.pathname+url.search
                    );
                }
            }
        }

        stats.served++;

        return originalFetch(file,{
            cache:"no-cache",
            signal:options?.signal || input?.signal
        });
    };

    window.IPOVerdictPublic = {

        mode:"published_snapshot",

        async report(){

            const manifest = await manifestPromise;

            return {
                ...stats,
                publishedAt:manifest.exported_at,
                availableEndpoints:Object.keys(
                    manifest.endpoints || {}
                ).length
            };
        }
    };

    async function showStatus(){

        const manifest = await manifestPromise;

        const bar = document.createElement("div");

        bar.id = "ivPublicStatus";

        bar.style.cssText = `
            padding:9px 14px;
            text-align:center;
            font-size:12px;
            color:#d8b66c;
            background:#141a24;
            border-bottom:1px solid rgba(216,182,108,.2);
        `;

        const date = new Date(
            manifest.exported_at
        );

        bar.textContent =
            "Published market snapshot | Updated: "+
            date.toLocaleString("en-IN",{
                timeZone:"Asia/Kolkata"
            })+" IST | Not live";

        document.body.prepend(bar);
    }

    document.addEventListener(
        "DOMContentLoaded",
        ()=>showStatus().catch(console.error)
    );

})();
