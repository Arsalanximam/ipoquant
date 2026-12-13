
(function(){

    "use strict";

    const previousFetch = window.fetch.bind(window);

    const cache = new Map();

    async function read(path){

        if(!cache.has(path)){

            cache.set(path,
                previousFetch(path).then(async r=>{

                    if(!r.ok){
                        throw new Error("Data unavailable");
                    }

                    return r.json();

                }).catch(error=>{

                    cache.delete(path);
                    throw error;
                })
            );
        }

        return cache.get(path);
    }

    function response(data,status=200){

        return new Response(
            JSON.stringify(data),
            {
                status,
                headers:{
                    "Content-Type":"application/json"
                }
            }
        );
    }

    function summarize(rows){

        const values = rows.map(
            r=>r.listing_return_pct
        ).filter(
            v=>typeof v==="number" && Number.isFinite(v)
        ).sort((a,b)=>a-b);

        const n = values.length;

        const positive = values.filter(v=>v>0).length;
        const negative = values.filter(v=>v<0).length;

        const round = v=>Math.round(v*100)/100;

        return {

            records:n,

            average_return_pct:n
                ?round(values.reduce((a,b)=>a+b,0)/n)
                :null,

            median_return_pct:n
                ?round(
                    (values[Math.floor((n-1)/2)]
                    +values[Math.floor(n/2)])/2
                ):null,

            positive,
            negative,
            flat:n-positive-negative,

            positive_pct:n
                ?round(positive/n*100)
                :0
        };
    }

    window.fetch = async function(input,options){

        const raw = typeof input==="string"
            ?input
            :input instanceof URL
                ?input.href
                :input.url;

        const url = new URL(raw,location.href);

        const method = (
            options?.method || input?.method || "GET"
        ).toUpperCase();

        if(
            url.origin!==location.origin
            || method!=="GET"
        ){
            return previousFetch(input,options);
        }

        const path = url.pathname;

        const year = url.searchParams.get("year") || "0";

        const category = (
            url.searchParams.get("category") || "all"
        ).toLowerCase();

        if(path==="/api/historical/explorer"){

            const supported = [
                "year","category","search"
            ];

            if([...url.searchParams.keys()].some(
                key=>!supported.includes(key)
            )){
                return previousFetch(input,options);
            }

            const original = await read(
                "/data/historical-explorer.json"
            );

            const query = (
                url.searchParams.get("search") || ""
            ).toLowerCase();

            const rows = original.records.filter(r=>

                (
                    year==="0" || year==="all"
                    || String(r.year)===year
                )

                && (
                    category==="all"
                    || String(r.category).toLowerCase()
                        ===category
                )

                && String(r.company || "")
                    .toLowerCase().includes(query)
            );

            return response({

                ...original,

                records:rows,

                summary:summarize(rows),

                annual_performance:
                    original.available_years.map(y=>({

                        year:y,

                        ...summarize(rows.filter(
                            r=>String(r.year)===String(y)
                        ))

                    })).filter(r=>r.records>0),

                category_performance:
                    original.available_categories.map(c=>({

                        category:c,

                        ...summarize(rows.filter(
                            r=>r.category===c
                        ))

                    })).filter(r=>r.records>0)

            });
        }

        if(
            path==="/api/research/return-distribution"
            || path==="/api/research/sector-performance"
        ){

            if([...url.searchParams.keys()].some(
                k=>!["year","category"].includes(k)
            )){
                return previousFetch(input,options);
            }

            const manifest = await read(
                "/data/manifest.json"
            );

            const params = new URLSearchParams({
                year:year==="all"?"0":year,
                category
            });

            const file = manifest.filtered_endpoints?.[
                path+"?"+params.toString()
            ];

            if(file){
                return response(await read(file));
            }

            return previousFetch(input,options);
        }

        if(
            path==="/api/ipos"
            || path==="/api/dashboard"
            || path==="/api/market/gmp-history"
        ){

            if(!url.search){

                const manifest = await read(
                    "/data/manifest.json"
                );

                const file = manifest.endpoints[path];

                if(file){
                    return response(await read(file));
                }
            }
        }

        return previousFetch(input,options);
    };

    window.IPOVerdictPublicMode = true;

})();
