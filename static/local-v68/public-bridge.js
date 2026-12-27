
(() => {

    "use strict";

    const nativeFetch = window.fetch.bind(window);

    function normalize(path) {

        try {

            const u = new URL(path, location.origin);

            return decodeURIComponent(u.pathname)
                + u.search;

        } catch {

            return path;
        }
    }

    async function jsonFile(path) {

        try {

            const response = await nativeFetch(
                path,
                {cache:"no-cache"}
            );

            if(!response.ok) return null;

            return await response.json();

        } catch {

            return null;
        }
    }

    function dataPath(value) {

        if(typeof value === "string") {

            if(/^\/?data\/[^?#]+\.json$/.test(value)) {

                return value.startsWith("/")
                    ? value : "/" + value;
            }

            return null;
        }

        if(value && typeof value === "object") {

            for(const key of [
                "file","path","url","asset","filename"
            ]) {

                const result = dataPath(value[key]);

                if(result) return result;
            }
        }

        return null;
    }

    function lookup(object, endpoint) {

        if(!object || typeof object !== "object")
            return null;

        for(const [key,value] of Object.entries(object)) {

            if(
                key.startsWith("/api/") &&
                normalize(key) === normalize(endpoint)
            ) {

                const result = dataPath(value);

                if(result) return result;
            }
        }

        for(const value of Object.values(object)) {

            if(value && typeof value === "object") {

                const result = lookup(value,endpoint);

                if(result) return result;
            }
        }

        return null;
    }

    const direct = {

        "/api/ipos": "/data/ipos.json",

        "/api/dashboard": "/data/dashboard.json",

        "/api/market/gmp-history":
            "/data/gmp-history.json",

        "/api/market/gmp-movements":
            "/data/gmp-movements.json",

        "/api/research/historical-accuracy":
            "/data/historical-accuracy.json",

        "/api/historical/explorer":
            "/data/historical-explorer.json",

        "/api/research/return-distribution":
            "/data/return-distribution.json",

        "/api/research/sector-performance":
            "/data/sector-performance.json"
    };

    function errorResponse(message, status=503) {

        return new Response(
            JSON.stringify({detail:message}),
            {
                status,
                headers:{
                    "Content-Type":
                        "application/json; charset=utf-8"
                }
            }
        );
    }

    window.fetch = async function(input, init) {

        const raw = typeof input === "string"
            ? input
            : input.url || String(input);

        const url = new URL(raw,location.origin);

        if(
            url.origin !== location.origin ||
            !url.pathname.startsWith("/api/")
        ){

            return nativeFetch(input,init);
        }

        const method = (
            init?.method || input?.method || "GET"
        ).toUpperCase();

        if(method !== "GET") {

            return errorResponse(
                "This operation requires the live backend.",
                405
            );
        }

        const endpoint = url.pathname + url.search;

        const detail=url.pathname.match(
            /^\/api\/ipo\/([^/]+)(?:\/(history|financials))?$/
        );

        let current=null;

        if(detail){

            const name=decodeURIComponent(
                detail[1]
            ).trim();

            current=window.rows75?.get(name)?.item;

            if(!current){

                const list=await jsonFile(
                    '/data/ipos.json'
                );

                const exact=(
                    Array.isArray(list)?list:[]
                ).filter(x=>x.company===name);

                if(exact.length===1)
                    current=exact[0];
            }

            if(current?.notice72===true){

                if(detail[2])
                    return errorResponse(
                        "Report not published yet",404
                    );

                return Response.json({
                    ...current,
                    summaryOnly:true
                });
            }
        }

        const [snapshot,manifest] = await Promise.all([
            jsonFile("/data/v68-routes.json"),
            jsonFile("/data/manifest.json")
        ]);

        const snapshotRoutes = snapshot?.routes || {};

        const snapshotKey = Object.keys(
            snapshotRoutes
        ).find(key =>
            normalize(key) === normalize(endpoint)
        );

        const snapshotPath = snapshotKey
            ? snapshotRoutes[snapshotKey]
            : null;

        const manifestPath = lookup(
            manifest?.endpoints,endpoint
        ) || lookup(
            manifest?.filtered_endpoints,endpoint
        );

        let filteredPath = null;

        const filter = url.pathname.match(
            /^\/api\/research\/(return-distribution|sector-performance)$/
        );

        if(filter && url.search){

            const year = url.searchParams.get("year") || "0";

            const category = (
                url.searchParams.get("category") || "all"
            ).toLowerCase();

            if(
                /^\d{1,4}$/.test(year) &&
                /^(all|mainboard|sme)$/.test(category)
            ){

                filteredPath =
                    "/data/filtered/" +
                    filter[1] + "-" +
                    year + "-" +
                    category + ".json";
            }
        }

        const manifestTime = Date.parse(
            manifest?.exported_at || ""
        );

        const snapshotTime = Date.parse(
            snapshot?.exported_at || ""
        );

        const newerManifest =
            Number.isFinite(manifestTime) &&
            Number.isFinite(snapshotTime) &&
            manifestTime > snapshotTime;

        let choices;

        if(
            url.pathname === "/api/ipos" ||
            url.pathname === "/api/dashboard"
        ){

            choices = [direct[url.pathname]];

        }else if(newerManifest){

            choices = [
                manifestPath,
                filteredPath,
                direct[endpoint],
                snapshotPath
            ];

        }else{

            choices = [
                snapshotPath,
                manifestPath,
                filteredPath,
                direct[endpoint]
            ];
        }

        for(const path of [...new Set(choices)]){

            if(!path) continue;

            const data = await jsonFile(path);

            if(data !== null){

                return new Response(
                    JSON.stringify(data),
                    {
                        status:200,
                        headers:{
                            "Content-Type":
                                "application/json; charset=utf-8"
                        }
                    }
                );
            }
        }

        if(current && !detail[2])
            return Response.json({...current,summaryOnly:true});

        return errorResponse(
            "Data unavailable in this public snapshot: "
            + endpoint
        );
    };

})();
