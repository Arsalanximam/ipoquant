
(function(){

    "use strict";

    const errors = [];

    function record(type,message){

        errors.push({
            type,
            message:String(message).slice(0,300),
            time:new Date().toISOString()
        });

        if(errors.length>100) errors.shift();
    }

    window.addEventListener("error",event=>{

        if(event.message){

            record("JavaScript",event.message);

        }else if(event.target?.src || event.target?.href){

            record("Resource","Resource failed to load");
        }

    },true);

    window.addEventListener("unhandledrejection",event=>{

        record(
            "Unhandled Promise",
            event.reason?.message || event.reason
        );
    });

    window.IPOVerdictDiagnostics = {

        report(){

            const counts = {};

            document.querySelectorAll("[id]").forEach(el=>{

                counts[el.id] = (counts[el.id] || 0)+1;
            });

            const duplicates = Object.entries(counts)
                .filter(([,count])=>count>1)
                .map(([id,count])=>({id,count}));

            const resources = performance.getEntriesByType(
                "resource"
            );

            const api = resources.filter(r=>{

                const url = new URL(r.name);

                return url.origin===location.origin &&
                    url.pathname.startsWith("/api/");
            });

            const requests = {};

            api.forEach(r=>{

                const path = new URL(r.name).pathname;

                requests[path] = (requests[path] || 0)+1;
            });

            const report = {

                errors:errors.slice(),

                duplicateIds:duplicates,

                failedApiRequests:api.filter(r=>
                    r.responseStatus>=400
                ).map(r=>({
                    endpoint:new URL(r.name).pathname,
                    status:r.responseStatus
                })),

                apiRequests:requests,

                viewportWidth:window.innerWidth,

                documentWidth:
                    document.documentElement.scrollWidth,

                horizontalOverflow:
                    document.documentElement.scrollWidth >
                    window.innerWidth+2
            };

            console.log("IPO QUANT DIAGNOSTICS",report);

            return report;
        }
    };

})();
