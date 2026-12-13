
(function(){

    "use strict";

    const previousFetch = window.fetch.bind(window);

    let companyPromise = null;

    function loadCompanies(){

        if(!companyPromise){

            companyPromise = previousFetch(
                "/data/ipos.json"
            ).then(async response=>{

                if(!response.ok){
                    throw new Error("IPO data unavailable");
                }

                const data = await response.json();

                return Array.isArray(data)
                    ? data
                    : data.ipos || [];

            }).catch(error=>{

                companyPromise = null;
                throw error;
            });
        }

        return companyPromise;
    }

    function normalize(value){

        return String(value || "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g," ")
            .trim();
    }

    function displayName(value){

        return String(value || "")
            .replace(
                /\s+(?:IPO|NSE SME|BSE SME)(?:\s+[OCU])?$/i,
                ""
            ).trim();
    }

    window.IPOVerdictPublicSearch = async function(query){

        const rows = await loadCompanies();

        const q = normalize(query);

        if(!q) return [];

        return rows.filter(row=>{

            const name = normalize(row.company);

            return q.split(" ").every(
                word=>name.includes(word)
            );

        }).sort((a,b)=>{

            const first = normalize(a.company);
            const second = normalize(b.company);

            return Number(second.startsWith(q))
                - Number(first.startsWith(q))
                || first.localeCompare(second);

        }).slice(0,12).map(row=>({

            ...row,

            company:row.company,
            name:displayName(row.company),
            display_name:displayName(row.company)

        }));
    };

    window.fetch = async function(input,options){

        const raw = typeof input==="string"
            ? input
            : input instanceof URL
                ? input.href
                : input.url;

        const url = new URL(raw,location.href);

        const method = (
            options?.method || input?.method || "GET"
        ).toUpperCase();

        if(
            url.origin===location.origin
            && url.pathname==="/api/search"
            && method==="GET"
        ){

            const results = await window.IPOVerdictPublicSearch(
                url.searchParams.get("q") || ""
            );

            return new Response(
                JSON.stringify(results),
                {
                    status:200,
                    headers:{
                        "Content-Type":"application/json"
                    }
                }
            );
        }

        return previousFetch(input,options);
    };

})();
