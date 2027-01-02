
(function(){
    "use strict";

    if(window.QuantIntelligence) return;
    window.QuantIntelligence = true;

    let dataset = null;

    const normalize = value => String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g," ")
        .replace(/\s+/g," ")
        .trim();

    const companyName = row => String(row.company || "")
        .replace(/\s+(IPO|NSE SME|BSE SME)(\s+[OCU])?$/i,"")
        .trim();

    const value = v =>
        v === null || v === undefined || v === ""
        ? "Unavailable" : String(v);

    const money = v =>
        v === null || v === undefined || v === ""
        ? "Unavailable" : "\u20b9" + v;

    // Share simultaneous dashboard requests.
    let expires = 0, loading = null;
    async function loadData(){
        if(dataset && Date.now()<expires) return dataset;
        if(!loading) loading=fetch("/api/dashboard",{
            cache:"no-store",signal:AbortSignal.timeout(15000)
        }).then(async response=>{
            if(!response.ok) throw new Error("Dashboard unavailable");
            const payload=await response.json();
            if(!Array.isArray(payload?.ipos)) throw new Error("Invalid dashboard response");
            dataset=payload.ipos;
            expires=Date.now()+60000;
            return dataset;
        }).finally(()=>{loading=null});
        return loading;
    }

    const definitions = {
        gmp:
            "Grey Market Premium is an unofficial premium quoted outside the formal exchange. It does not guarantee a listing price or return.",

        qib:
            "Qualified Institutional Buyers are eligible institutional investors. Their subscription ratio measures demand relative to shares allocated to that category.",

        retail:
            "Retail subscription measures applications relative to shares reserved for retail investors.",

        subscription:
            "Subscription measures demand relative to available shares. For example, 5x means applications for five times the offered quantity.",

        pe:
            "Price-to-Earnings ratio compares share price with earnings per share. It requires positive, meaningful earnings and appropriate peer comparisons.",

        peg:
            "PEG compares the P/E ratio with earnings growth. Its interpretation depends on reliable and comparable growth assumptions.",

        roic:
            "Return on Invested Capital measures how efficiently a business generates operating profit from invested capital.",

        anchor:
            "Anchor investors are eligible institutional investors allocated shares before the public issue opens. Their participation does not guarantee returns.",

        mainboard:
            "Mainboard IPOs list on the main exchange platform. SME IPOs list on dedicated platforms for eligible smaller enterprises.",

        allotment:
            "Allotment is the allocation of IPO shares to applicants. It is separate from the listing date."
    };

    function findCompanies(query,rows){

        const q = normalize(query);

        return rows.filter(row=>{
            const name = normalize(companyName(row));
            const first = name.split(" ")[0];

            return name.length > 2 && (
                q.includes(name) ||
                (first.length >= 4 &&
                 q.split(" ").includes(first))
            );
        });
    }

    function summarize(row){

        return [
            companyName(row),
            "",
            "Status: " + value(row.status),
            "Issue price: " + money(row.price),
            "IPO size: " + value(row.ipo_size),
            "Lot size: " + value(row.lot_size),
            "Opening date: " + value(row.open_date),
            "Closing date: " + value(row.close_date),
            "Scheduled listing: " + value(row.listing_date),
            "",
            "Recorded GMP: " + money(row.gmp_value),
            "Recorded subscription: " +
                value(row.sub_overall),
            "",
            "Source: Published IPO dataset.",
            "GMP is unofficial and not a guaranteed return."
        ].join("\n");
    }


    /* V164 GENERATIVE ENGINE */

    
    let aiLoading = false;
    let conversation = [];

    
/* V165 RESEARCH ENGINE */

    const researchCache = new Map();

    let activeResearchCompanies = [];

    async function retrieveResearch(company){

        const existing=researchCache.get(company);
        if(existing && existing.until>Date.now()) return existing.request;
        const request=requestResearch(company);
        researchCache.set(company,{request,until:Date.now()+60000});
        if(researchCache.size>32) researchCache.delete(researchCache.keys().next().value);
        try{
            const data=await request;
            if(Object.values(data).some(x=>x===null)) researchCache.delete(company);
            return data;
        }catch(error){
            researchCache.delete(company);
            throw error;
        }
    }

    async function requestResearch(company){

        const base =
            "/api/ipo/" + encodeURIComponent(company);

        const endpoints = {
            financials: base + "/financials",
            history: base + "/history",
            subscription: base + "/subscription-trends",
            analysis: base
        };

        const results = await Promise.all(
            Object.entries(endpoints).map(
                async ([name,url])=>{

                    try{

                        const response = await fetch(url,{signal:AbortSignal.timeout(25000)});

                        if(!response.ok){
                            return [name,null];
                        }

                        const data = await response.json();

                        return [name,data];

                    }catch(error){

                        return [name,null];

                    }
                }
            )
        );

        const result = Object.fromEntries(results);


        return result;
    }

    function compactResearch(data){

        if(!data || typeof data !== "object"){
            return null;
        }

        const financials = data.financials || {};
        const history = data.history || {};
        const subscription = data.subscription || {};
        const analysis = data.analysis || {};

        return {
            financial_records:
                financials.financials || null,

            financial_health:
                financials.financial_health || null,

            valuation:
                financials.valuation || null,

            peer_valuation:
                financials.peer_valuation || null,

            financial_source:
                financials.source || null,

            financial_source_url:
                financials.source_url || null,

            recent_gmp_observations:
                Array.isArray(history.gmp_history)
                ? history.gmp_history.slice(-5)
                : [],

            recent_subscription_observations:
                Array.isArray(history.subscription_history)
                ? history.subscription_history.slice(-5)
                : [],

            subscription_summary:
                subscription.summary || null,

            subscription_intelligence:
                history.analytics?.subscription_intelligence
                || null,

            gmp_momentum:
                history.analytics?.gmp_momentum || null,

            recorded_market_data: {
                price: analysis.price ?? null,
                gmp: analysis.gmp_value ?? null,
                subscription: analysis.sub_overall ?? null,
                ind: analysis.sub_ind ?? null, retail: analysis.sub_retail ?? null,
                qib: analysis.sub_qib ?? null, nii: analysis.sub_nii ?? null,
                provenance: analysis.data_quality?.fields || null
            }
        };
    }

    async function buildResearchContext(query,rows){

        const matched = findCompanies(query,rows);

        if(matched.length){

            activeResearchCompanies =
                matched.slice(0,2).map(row=>row.company);
        }

        if(!activeResearchCompanies.length){
            return [];
        }

        const results = await Promise.all(
            activeResearchCompanies.map(async company=>{

                const research =
                    await retrieveResearch(company);

                return {
                    company,
                    evidence:compactResearch(research)
                };
            })
        );

        return results;
    }

    function limitResearch(value,maxLength=4500){

        const serialized = JSON.stringify(value);

        if(serialized.length <= maxLength){
            return serialized;
        }

        const reduced = value.map(item=>{

            const evidence = item.evidence || {};

            return {
                company:item.company,

                financial_records:
                    Array.isArray(evidence.financial_records)
                    ? evidence.financial_records.slice(-3)
                    : evidence.financial_records,

                valuation:evidence.valuation,

                financial_health:evidence.financial_health,

                financial_source:evidence.financial_source,

                subscription_summary:
                    evidence.subscription_summary,

                recorded_market_data:
                    evidence.recorded_market_data
            };
        });

        const text = JSON.stringify(reduced);

        if(text.length <= maxLength){
            return text;
        }

        return JSON.stringify(
            reduced.map(item=>({
                company:item.company,
                recorded_market_data:item.recorded_market_data,
                financial_source:item.financial_source,
                note:"Detailed evidence exceeds context budget."
            }))
        );
    }



    /* V166 CONVERSATION ENGINE */

    let selectedCompany = null;
    let lastTopic = "";
    let chatLanguage = "english";

    function conversationalMatch(query,rows){

        const q = normalize(query);
        const tokens = q.split(" ").filter(
            token => token.length >= 3
        );

        const scored = rows.map(row=>{

            const name = normalize(companyName(row));
            const parts = name.split(" ");

            let score = 0;

            if(q.includes(name)) score += 100;

            for(const token of tokens){

                if(parts.includes(token))
                    score += 12;

                else if(parts.some(
                    part => part.startsWith(token)
                )) score += 5;
            }

            return {row,score};

        }).filter(item=>item.score > 0)
          .sort((a,b)=>b.score-a.score);

        if(!scored.length) return null;

        if(scored.length > 1 &&
           scored[0].score === scored[1].score)
            return null;

        return scored[0].row;
    }

    
function hi806(q){

 q=String(q||'').trim()

 if(/\b(?:in|use|only|reply in)\s+english\b|\benglish (?:only|mein|me)\b/i.test(q))
  return false

 return /[\u0900-\u097f]|\b(hinglish|kya|kaise|kaisa|kaisi|kitna|kitni|kitne|batao|btao|bata|iska|uska|iske|iski|hai|hain|samjha[o]?|samjhaaye|paisa|lagega|acha|achha|aur|bhai|kisne|kaun|banaya|kyu|kyun|mujhe|chahiye|karu|karo|nahi|mein|kab|hoga|hogi|dikhao|bataiye|namaste|aaj|ka|ki|ke|matlab|hota|hoti|samjho|bta|btaana|konsa|kaunsa|sahi|raha|rahi)\b/i.test(q)
}
function formatINR(number){

        return new Intl.NumberFormat("en-IN",{
            style:"currency",
            currency:"INR",
            maximumFractionDigits:2
        }).format(number);
    }

    function validFact(v){

        return v !== null &&
               v !== undefined &&
               v !== "" &&
               Number.isFinite(Number(v));
    }

    function overview(row){

        const name = companyName(row);

        return [
            name,
            "",
            "Issue price: " + money(row.price),
            "IPO size: " + value(row.ipo_size),
            "Lot size: " + value(row.lot_size),
            "Recorded status: " + value(row.status),
            "Opening: " + value(row.open_date),
            "Closing: " + value(row.close_date),
            "Scheduled listing: " + value(row.listing_date),
            "",
            chatLanguage === "hinglish"
            ? "Iske financials, subscription ya lot value ke bare mein bhi pooch sakte ho."
            : "You can ask me about its financials, subscription, lot value or listing schedule."
        ].join("\n");
    }


    /* V170 RESEARCH WORKSPACE */

    function editDistance(a,b){

        const d = Array.from(
            {length:b.length+1},(_,i)=>i
        );

        for(let i=1;i<=a.length;i++){

            let previous = d[0];
            d[0] = i;

            for(let k=1;k<=b.length;k++){

                const old = d[k];

                d[k] = Math.min(
                    d[k]+1,
                    d[k-1]+1,
                    previous+(a[i-1]===b[k-1]?0:1)
                );

                previous = old;
            }
        }

        return d[b.length];
    }

    function fuzzyCompany(query,rows){

        const ignored = new Set([
            "about","company","financial","financials",
            "profit","revenue","listing","price","issue",
            "share","shares","explain","compare","market",
            "subscription","upcoming","closed","open",
            "mainboard","details","valuation","batao",
            "kitna","kaise","please","which","their",
            "growth","meaning","research","current",
            "calculate","margin","developer","creator"
        ]);

        const words = normalize(query).split(" ")
            .filter(w=>w.length>=5 && !ignored.has(w));

        const matches = [];

        for(const row of rows){

            const name = normalize(companyName(row))
                .split(" ")
                .filter(w=>w.length>=5 &&
                    !ignored.has(w));

            let best = Infinity;

            for(const a of words){

                for(const b of name){

                    const distance = editDistance(a,b);

                    if(distance<=1 ||
                       (a.length>=8 && distance<=2)){

                        best = Math.min(best,distance);
                    }
                }
            }

            if(Number.isFinite(best))
                matches.push({row,best});
        }

        matches.sort((a,b)=>a.best-b.best);

        if(!matches.length) return null;

        if(matches.length>1 &&
           matches[0].best===matches[1].best)
            return null;

        return matches[0].row;
    }

    function financialCalculator(query){

        const q = String(query).toLowerCase();

        if(!/\b(calculate|calculator|formula|compute)\b/.test(q))
            return null;

        const formulas = [
            {
                name:"ROIC",
                pattern:/\broic\b/,
                formula:"NOPAT / Invested capital x 100",
                a:"nopat",b:"invested capital",factor:100
            },
            {
                name:"PEG",
                pattern:/\bpeg\b/,
                formula:"P/E / Earnings growth rate in percent",
                a:"pe",b:"growth",factor:1
            },
            {
                name:"P/E",
                pattern:/\bpe\b|p\/e/,
                formula:"Share price / EPS",
                a:"price",b:"eps",factor:1
            },
            {
                name:"EPS",
                pattern:/\beps\b/,
                formula:"Earnings attributable to ordinary shareholders / Weighted average ordinary shares",
                a:"earnings",b:"shares",factor:1
            },
            {
                name:"Profit margin",
                pattern:/profit margin/,
                formula:"Net profit / Revenue x 100",
                a:"profit",b:"revenue",factor:100
            },
            {
                name:"Revenue growth",
                pattern:/revenue growth/,
                formula:"(Current revenue - Previous revenue) / Previous revenue x 100",
                a:"current",b:"previous",factor:100,
                growth:true
            },
            {
                name:"Debt-to-equity",
                pattern:/debt.to.equity/,
                formula:"Debt / Equity",
                a:"debt",b:"equity",factor:1
            }
        ];

        const f = formulas.find(x=>x.pattern.test(q));

        if(!f) return null;

        function number(key){

            const match = q.match(
                new RegExp("\\b"+key+
                "\\s*[:=]\\s*(-?\\d+(?:\\.\\d+)?)")
            );

            return match ? Number(match[1]) : null;
        }

        const a = number(f.a);
        const b = number(f.b);

        const example = "Calculate "+f.name+
            " "+f.a+"=100 "+f.b+"=50";

        if(a===null || b===null){

            return f.name+"\n\nFormula: "+f.formula+
                "\n\nEnter both values in consistent units."+
                "\nExample: "+example;
        }

        if(b<=0)
            return "A positive denominator is required for this calculation.";

        const result = (
            f.growth ? (a-b)/b : a/b
        )*f.factor;

        if(!Number.isFinite(result))
            return "The calculation could not be completed.";

        return f.name+"\n\nFormula: "+f.formula+
            "\n"+f.a+": "+a+
            "\n"+f.b+": "+b+
            "\n\nResult: "+Number(result.toFixed(4))+
            (f.factor===100?"%":"")+
            "\n\nCalculated from your supplied inputs, not verified company figures.";
    }



    /* V171 RESEARCH INTELLIGENCE PRO */

    let researchVisual = null;

    function researchNumber(v){

        if(v===null || v===undefined ||
           v==="" || typeof v==="boolean")
            return null;

        if(typeof v==="string" && !v.trim())
            return null;

        const n = Number(v);

        return Number.isFinite(n) ? n : null;
    }

    function researchRatio(v){

        const n = researchNumber(v);

        return n===null
            ? "Unavailable"
            : n.toFixed(2)+"x";
    }

    function researchLot(row){

        const price = researchNumber(row.price);
        const lot = researchNumber(row.lot_size);

        if(price===null || lot===null ||
           price<=0 || lot<=0)
            return "Unavailable";

        return formatINR(price*lot);
    }

    function researchMetrics(row){

        return [
            ["Issue price",money(row.price)],
            ["Issue size",value(row.ipo_size)],
            ["Lot size",value(row.lot_size)],
            ["Lot value",researchLot(row)],
            ["Recorded GMP",money(row.gmp_value)],
            ["GMP percentage",
                researchNumber(row.gmp_pct)===null
                ? "Unavailable"
                : row.gmp_pct+"%"],
            ["Overall subscription",
                researchRatio(row.sub_overall)],
            ["QIB",researchRatio(row.sub_qib)],
            ["Individual (IND)",researchRatio(row.sub_ind)],
            ["Retail",researchRatio(row.sub_retail)],
            ["NII",researchRatio(row.sub_nii)],
            ["Status",value(row.status)],
            ["Opening",value(row.open_date)],
            ["Closing",value(row.close_date)],
            ["Scheduled listing",value(row.listing_date)]
        ];
    }

    function comparisonCompanies(query,rows){

        const cleaned = normalize(query);

        const parts = cleaned
            .replace(/\b(compare|comparison|financials|financial|performance|between|ipo|ipos)\b/g," ")
            .split(/\b(?:and|vs|versus|with|aur)\b/)
            .map(s=>s.trim())
            .filter(Boolean);

        const found = [];

        for(const part of parts){

            const row =
                conversationalMatch(part,rows)
                || fuzzyCompany(part,rows);

            if(row &&
               !found.some(r=>r.company===row.company)){

                found.push(row);
            }
        }

        return found;
    }

    function financialFields(data){

        const result = new Map();

        if(!data || data.available===false)
            return result;

        const groups = [
            ["Financials",data.financials],
            ["Valuation",data.valuation],
            ["Financial health",data.financial_health]
        ];

        function walk(obj,path,depth){

            if(depth>5 || result.size>=80 ||
               obj===null || obj===undefined)
                return;

            if(Array.isArray(obj)){

                obj.slice(-4).forEach((record,i)=>{

                    const period =
                        record?.period ||
                        record?.financial_year ||
                        record?.year ||
                        record?.date ||
                        "Record "+(i+1);

                    walk(
                        record,
                        path+" / "+period,
                        depth+1
                    );
                });

                return;
            }

            if(typeof obj==="object"){

                for(const [key,val] of Object.entries(obj)){

                    walk(
                        val,
                        path+" / "+key.replace(/_/g," "),
                        depth+1
                    );
                }

                return;
            }

            if(typeof obj==="number" ||
               typeof obj==="string"){

                result.set(path,String(obj));
            }
        }

        groups.forEach(([label,data])=>
            walk(data,label,0)
        );

        return result;
    }

    function historyPoints(raw,field){

        if(!Array.isArray(raw))
            return [];

        return raw.map(p=>({

            time:p.fetched_at || p.timestamp,

            value:researchNumber(
                field==="gmp"
                ? p.value ?? p.gmp
                : field==="overall"
                ? p.overall ?? p.value
                : p[field]
            )

        })).filter(p=>

            p.value!==null &&
            Number.isFinite(Date.parse(p.time))

        ).sort((a,b)=>

            Date.parse(a.time)-Date.parse(b.time)
        );
    }

    function historySummary(points,unit){

        if(!points.length)
            return "No recorded observations available.";

        const values = points.map(p=>p.value);

        const format = n=>unit==="INR"
            ? formatINR(n)
            : n.toFixed(2)+"x";

        const first = values[0];
        const latest = values[values.length-1];

        return [
            "Observations: "+points.length,
            "First: "+format(first),
            "Latest: "+format(latest),
            "High: "+format(Math.max(...values)),
            "Low: "+format(Math.min(...values)),
            "Net change: "+format(latest-first),
            "",
            "Latest observation: "+
            new Date(points[points.length-1].time)
                .toLocaleString("en-IN",{
                    timeZone:"Asia/Kolkata"
                })+" IST"
        ].join("\n");
    }

    async function advancedResearch(query,row,rows){

        const q = normalize(query);

        if(/\b(compare|comparison|versus|vs)\b/.test(q)){

            const companies =
                comparisonCompanies(query,rows);

            if(companies.length<2){

                return "Mention two company names, for example: Compare Appl and Lalbaba.";
            }

            if(companies.length>3){

                return "Compare up to three companies at a time.";
            }

            const financial =
                /\b(financial|financials|profit|revenue|valuation|performance)\b/.test(q);

            if(financial){

                const research = await Promise.all(
                    companies.map(r=>
                        retrieveResearch(r.company)
                    )
                );

                const fields = research.map(r=>
                    financialFields(r.financials)
                );

                const keys = [
                    ...new Set(
                        fields.flatMap(f=>[...f.keys()])
                    )
                ].slice(0,60);

                if(!keys.length)
                    return "Comparable financial records are unavailable.";

                researchVisual = {
                    type:"table",
                    headings:[
                        "Recorded field",
                        ...companies.map(companyName)
                    ],
                    rows:keys.map(key=>[
                        key,
                        ...fields.map(f=>
                            f.get(key)||"Unavailable"
                        )
                    ]),
                    note:"Check reporting periods, accounting basis and units before comparing."
                };

                return "Financial comparison\n\n"+
                    companies.map(companyName).join(" vs ")+
                    "\n\nRecorded fields are shown without estimating missing figures.";
            }

            const metrics = companies.map(
                researchMetrics
            );

            researchVisual = {
                type:"table",
                headings:[
                    "Metric",
                    ...companies.map(companyName)
                ],
                rows:metrics[0].map((metric,i)=>[
                    metric[0],
                    ...metrics.map(m=>m[i][1])
                ]),
                note:"Published snapshots. Not a ranking or investment recommendation."
            };

            return "Company comparison\n\n"+
                companies.map(companyName).join(" vs ");
        }

        if(!row) return null;

        const name = companyName(row);

        if(/\b(timeline|schedule|important dates)\b/.test(q)){

            researchVisual = {
                type:"timeline",
                items:[
                    ["IPO opening",value(row.open_date)],
                    ["IPO closing",value(row.close_date)],
                    ["Scheduled allotment",
                        value(row.allotment_date)],
                    ["Scheduled listing",
                        value(row.listing_date)]
                ]
            };

            return name+"\n\nIPO timeline\n\nScheduled dates do not confirm that events have occurred.";
        }

        if(/\b(subscription|qib|ind|retail|nii)\b/.test(q) &&
           /\b(history|chart|trend|graph)\b/.test(q)){

            const research =
                await retrieveResearch(row.company);

            const raw =
                research.subscription?.history ||
                research.history?.subscription_history ||
                [];

            const series = [
                ["Overall","overall"],
                ["QIB","qib"],
                ["IND","ind"],
                ["Retail","retail"],
                ["NII","nii"]
            ].map(([label,field])=>({

                label,
                points:historyPoints(raw,field)

            })).filter(s=>s.points.length);

            if(!series.length)
                return name+"\n\nSubscription history is unavailable.";

            researchVisual = {
                type:"chart",
                title:"Subscription history",
                unit:"Multiple",
                series
            };

            return name+"\n\nRecorded subscription history"+
                "\n\n"+series.map(s=>

                    s.label+": "+
                    s.points[s.points.length-1]
                        .value.toFixed(2)+"x"

                ).join("\n")+
                "\n\nSelect a category to explore its recorded observations.";
        }

        if(/\b(history|gmp chart|gmp trend|gmp graph)\b/.test(q)){

            const research =
                await retrieveResearch(row.company);

            const points = historyPoints(
                research.history?.gmp_history,
                "gmp"
            );

            if(!points.length)
                return name+"\n\nHistorical GMP observations are unavailable.";

            researchVisual = {
                type:"chart",
                title:"GMP history",
                unit:"INR",
                series:[{
                    label:"GMP",
                    points
                }]
            };

            return name+"\n\n"+
                historySummary(points,"INR")+
                "\n\nHistorical observations are not forecasts.";
        }

        if(/\b(coverage|evidence|data quality|data availability)\b/.test(q)){

            const research =
                await retrieveResearch(row.company);

            const f = research.financials;

            const checks = [
                ["Issue price",
                    researchNumber(row.price)!==null],
                ["Lot size",
                    researchNumber(row.lot_size)!==null],
                ["Recorded GMP",
                    researchNumber(row.gmp_value)!==null],
                ["Overall subscription",
                    researchNumber(row.sub_overall)!==null],
                ["QIB subscription",
                    researchNumber(row.sub_qib)!==null],
                row.sub_ind!=null ? ["IND subscription",researchNumber(row.sub_ind)!==null] :
                    ["Retail subscription",researchNumber(row.sub_retail)!==null],
                ["NII subscription",
                    researchNumber(row.sub_nii)!==null],
                ["Financial records",
                    !!f && f.available!==false &&
                    !!f.financials &&
                    Object.keys(f.financials).length>0],
                ["Valuation",
                    !!f?.valuation &&
                    Object.keys(f.valuation).length>0],
                ["Historical GMP",
                    !!research.history?.gmp_history?.length],
                ["Subscription history",
                    !!research.subscription?.history?.length ||
                    !!research.history?.subscription_history?.length]
            ];

            researchVisual = {
                type:"coverage",
                checks
            };

            return name+"\n\n"+
                checks.filter(x=>x[1]).length+
                " of "+checks.length+
                " checked fields available."+
                "\n\nData availability does not establish accuracy or independent verification.";
        }

        if(/\b(source|sources|timestamp|freshness|updated)\b/.test(q)){

            const research =
                await retrieveResearch(row.company);

            return [
                name,
                "",
                "GMP source: "+value(row.gmp_source),
                "Provider reported time: "+value(row.gmp_as_of),
                "Retrieved at: "+value(row.gmp_retrieved_at),
                "Subscription source: "+value(row.subscription_source),
                "Financial source: "+value(research.financials?.source),
                "",
                "Published records, not a live market feed."
            ].join("\n");
        }

        return null;
    }


    async function conversationalAnswer(query,reply){

        /* V167 CREATOR IDENTITY */

        const creatorName = "Arsalan Imam";
        chatLanguage=hi806(query)?"hinglish":"english";
        const cq = String(query)
            .toLowerCase()
            .normalize("NFKC");

        const creatorIntent =
            /who.*(made|maid|built|created|developed|designed|programmed)/i.test(cq)
            || /\b(your|ipo quant|quant ai)\b.*\b(creator|developer|founder|owner|author)\b/i.test(cq)
            || /\b(creator|developer|founder|owner)\b.*\b(you|ipo quant|quant ai)\b/i.test(cq)
            || /^(creator|developer|founder|owner|developer name|creator name)[?.! ]*$/i.test(cq)
            || /(kisne|kis ne|kaun|kon).*(banaya|bnaya|banai|develop)/i.test(cq)
            || /(tumhara|tera|aapka).*(developer|creator|malik)/i.test(cq)
            || /(\u0915\u093f\u0938\u0928\u0947|\u0915\u094c\u0928).*(\u092c\u0928\u093e\u092f\u093e|\u092c\u0928\u093e\u0908)/u.test(cq)
            || /(\u06a9\u0633|\u06a9\u0648\u0646).*(\u0628\u0646\u0627|\u062a\u062e\u0644\u06cc\u0642)/u.test(cq);

        
 if(creatorIntent)
  return hi806(query)
   ? "Mujhe "+creatorName+" ne banaya hai."
   : creatorName+" developed Quant AI.";

 const q=normalize(query);
 const rows=await loadData();

 const hi = chatLanguage === "hinglish";

        if(/^(hi|hello|hey|hii|hlo|namaste|good morning|good evening)$/.test(q)){

            return hi
                ? "Hello! Kis IPO ya financial concept ke bare mein janna hai?"
                : "Hello! Which IPO or financial concept would you like to explore?";
        }

        if(/^(thanks|thank you|thankyou|shukriya|ok|okay|acha|accha)$/.test(q)){

            return hi
                ? "Bilkul. Aur kya samajhna hai?"
                : "You're welcome. What else would you like to understand?";
        }

        if(/\b(buy|apply|recommend|guaranteed|best ipo|invest karu|lagana chahiye)\b/.test(q)){

            return hi
                ? "Main company ke financial facts aur risks samjha sakta hoon, lekin investment select nahi karunga."
                : "I can explain company facts, valuation concepts and risks, but cannot select an investment for you.";
        }

        const calculated = financialCalculator(query);

        if(calculated) return calculated;

        const matched = conversationalMatch(query,rows)
            || fuzzyCompany(query,rows);

        if(matched){

            selectedCompany = matched;

            if(typeof activeResearchCompanies !== "undefined"){
                activeResearchCompanies = [matched.company];
            }
        }

        const row = selectedCompany=selectedCompany ?
            rows.find(x=>x.company===selectedCompany.company &&
                (!selectedCompany.listing_date || x.listing_date===selectedCompany.listing_date)) || null : null;

        const advanced = await advancedResearch(
            query,row,rows
        );

        if(advanced) return advanced;

        const financialQuestion =
            /\b(revenue|profit|debt|financial|financials|earnings|valuation|roic|peg|pat|ebitda|balance sheet|cash flow|pe ratio|risk|risks)\b/.test(q);

        const generalList =
            /\b(upcoming|open|closed|mainboard|sme)\b/.test(q)
            && /\b(ipo|ipos|companies|list|show)\b/.test(q)
            && !matched;

        if(generalList){

            selectedCompany = null;
            activeResearchCompanies = [];

            return answer(query);
        }

        if(/\bcompare\b/.test(q)){

            const matches = findCompanies(query,rows);

            if(matches.length < 2)
                return "Please mention both company names.";

            return matches.slice(0,3)
                .map(overview)
                .join("\n\n----------------\n\n");
        }

        if(row){

            const name = companyName(row);

            if(/\b(lot|paisa|investment|amount|cost|lagega|kitna paisa)\b/.test(q)){

                lastTopic = "lot";

                if(!validFact(row.price) ||
                   !validFact(row.lot_size))
                    return "Lot value cannot be calculated because required data is missing.";

                const total =
                    Number(row.price) *
                    Number(row.lot_size);

                return name + "\n\n" +
                    value(row.lot_size) + " shares x " +
                    formatINR(Number(row.price)) +
                    " = " + formatINR(total) +
                    "\n\n" +
                    (hi
                    ? "Ye issue price ke hisaab se ek lot ki value hai."
                    : "This is the issue-price value of one lot.");
            }

            if(/\b(gmp|premium|grey market)\b/.test(q)){

                lastTopic = "gmp";

                return name + "\n\n" +
                    "Recorded GMP: " +
                    money(row.gmp_value) +
                    "\nSource: " + value(row.gmp_source) +
                    "\nReported at: " + value(row.gmp_as_of) +
                    "\nGMP percentage: " +
                    (validFact(row.gmp_pct)
                    ? row.gmp_pct + "%" : "Unavailable") +
                    "\n\n" +
                    (hi
                    ? "GMP unofficial estimate hai, guaranteed listing return nahi."
                    : "GMP is unofficial and does not guarantee a listing return.");
            }

            if(/\b(subscription|subscribed|qib|ind|retail|nii)\b/.test(q)){

                lastTopic = "subscription";

                const ratio = v =>
                    validFact(v) ? v + "x" : "Unavailable";

                return name + "\n\n" +
                    "Overall: " + ratio(row.sub_overall) +
                    "\nQIB: " + ratio(row.sub_qib) +
                    (row.sub_ind!=null || /\bind\b/.test(q) ? "\nIndividual (IND): "+ratio(row.sub_ind) : "")+
                    (row.sub_retail!=null || row.sub_ind==null || /\bretail\b/.test(q) ? "\nRetail: "+ratio(row.sub_retail) : "")+
                    "\nNII: " + ratio(row.sub_nii) +
                    "\nSource: "+value(row.subscription_source)+" (overall). Retrieved: "+value(row.subscription_retrieved_at)+
                    "\n\nSubscription measures recorded demand relative to offered shares.";
            }

            if(financialQuestion){

                lastTopic = "financials";

                reply.textContent =
                    "Checking company financial records...";

                const research =
                    await retrieveResearch(row.company);

                const f = research.financials;

                if(!f || f.available === false){

                    return name + "\n\n" +
                        (hi
                        ? "Financial records available nahi hain. Main revenue, profit ya debt ki figure guess nahi karunga."
                        : "Financial records are unavailable. Revenue, profit and debt cannot be established from the issue price.");
                }

                const sections = [
                    ["Financial records",f.financials],
                    ["Valuation",f.valuation],
                    ["Financial health",f.financial_health]
                ];

                const lines = [];

                function flatten(obj,prefix="",depth=0){

                    if(depth > 4 || lines.length >= 35)
                        return;

                    if(obj === null ||
                       obj === undefined) return;

                    if(typeof obj !== "object"){

                        lines.push(
                            prefix.replace(/_/g," ") +
                            ": " + String(obj)
                        );

                        return;
                    }

                    for(const [key,val] of Object.entries(obj)){

                        if(lines.length >= 35) break;

                        flatten(
                            val,
                            prefix
                            ? prefix + " / " + key
                            : key,
                            depth+1
                        );
                    }
                }

                for(const [label,data] of sections){

                    if(data &&
                       Object.keys(data).length){

                        lines.push("\n" + label);
                        flatten(data);
                    }
                }

                if(!lines.length)
                    return name +
                        "\n\nNo usable financial figures were found.";

                return name + "\n" +
                    lines.join("\n") +
                    "\n\nSource: " +
                    value(f.source) +
                    "\n" +
                    "Recorded figures; reporting units and periods must be checked.";
            }

            if(/\b(listing|allotment|date|opening|closing|kab)\b/.test(q)){

                lastTopic = "dates";

                return name + "\n\n" +
                    "Opening: " + value(row.open_date) +
                    "\nClosing: " + value(row.close_date) +
                    "\nAllotment: " + value(row.allotment_date) +
                    "\nScheduled listing: " + value(row.listing_date);
            }

            if(matched ||
               /\b(more|detail|details|batao|btao|bata|bare|about|iska|uska|aur|explain)\b/.test(q)){

                lastTopic = "overview";

                return overview(row);
            }
        }

        for(const [term,definition] of Object.entries(definitions)){

            if(q.split(" ").includes(term))
                return definition;
        }

        
return hi
            ? "Company ka naam ya financial topic batao, main available information explain karunga."
            : "Tell me a company name or financial topic and I'll explain the available information.";
    }


    
async function answer(query){

        const q = normalize(query);
        const rows = await loadData();

        if(/\b(buy|apply|recommend|guaranteed|best ipo)\b/.test(q)){
            return "I can explain IPO information, financial metrics and disclosed risks, but I cannot select investments or guarantee returns.";
        }

        const matches = findCompanies(query,rows);

        if(matches.length){

            if(/\bcompare\b/.test(q) && matches.length < 2){
                return "Please specify two company names for a comparison.";
            }

            return matches.slice(0,4)
                .map(summarize)
                .join("\n\n----------------\n\n");
        }

        const status = /\bupcoming\b/.test(q)
            ? "upcoming"
            : /\bopen\b/.test(q)
            ? "open"
            : /\bclosed\b/.test(q)
            ? "closed"
            : null;

        const category = /\bmainboard\b/.test(q)
            ? "mainboard"
            : /\bsme\b/.test(q)
            ? "sme"
            : null;

        if(status || category){

            const filtered = rows.filter(row=>{

                const s = normalize(row.status);

                if(s === "listed") return false;
                if(status && s !== status) return false;

                const market = normalize(
                    row.category ||
                    row.ipo_type ||
                    row.market_type ||
                    row.market ||
                    ""
                );

                const name = normalize(row.company);

                if(category === "sme")
                    return market.includes("sme") ||
                           /\bsme\b/.test(name);

                if(category === "mainboard")
                    return market.includes("mainboard");

                return true;
            });

            if(!filtered.length)
                return "No matching records with the requested status or explicit category were found.";

            return "Matching IPOs: " + filtered.length +
                "\n\n" + filtered.map(row=>
                    companyName(row) +
                    " | " + value(row.status) +
                    " | Opens: " + value(row.open_date)
                ).join("\n");
        }

        for(const [term,definition] of Object.entries(definitions)){

            if(q.split(" ").includes(term))
                return definition;
        }

        return "I can currently explain IPO terminology, retrieve company details and filter published IPO records by status or category.\n\nTry a company name, 'Upcoming IPOs', 'Explain ROIC' or 'What is QIB subscription?'.";
    }

    function start(){

        const launcher = document.createElement("button");

        launcher.id = "quantAiLauncher";
        launcher.type = "button";
        launcher.textContent = "\u2726 Quant AI";
        launcher.setAttribute("aria-expanded","false");

        const panel = document.createElement("section");

        panel.id = "quantAiPanel";
        panel.hidden = true;
        panel.setAttribute("aria-label","IPO research assistant");

        panel.innerHTML = `
            <div class="qa-header">
                <div>
                    <div class="qa-title">
                        Quant Intelligence
                    </div>
                    <div class="qa-subtitle">
                        Your IPO research assistant
                    </div>
                </div>
                <button class="qa-close"
                    aria-label="Close assistant">
                    &times;
                </button>
            </div>

            <div class="qa-messages"
                role="log" aria-live="polite">

                <div class="qa-message">
                    Understand IPO information without complicated financial jargon.
                </div>

                <div class="qa-suggestions">
                    <button>Upcoming IPOs</button>
                    <button>Open IPOs</button>
                    <button>Explain GMP</button>
                    <button>Explain ROIC</button>
                    <button>Explain QIB</button>
                    <button>Explain PEG</button>
                </div>

            </div>

            <form class="qa-form">
                <textarea rows="1"
                    aria-label="Research question"
                    placeholder="Ask anything about an IPO..."
                    maxlength="300"
                    autocomplete="off"></textarea>

                <button type="submit">Ask</button>
            </form>

            <div class="qa-footer">
                An external AI service processes your question and IPO data. Check figures against sources.
</div>
        `;

        document.body.append(launcher,panel);

        const tools = document.createElement("div");

        tools.className = "qa-tools";

        tools.innerHTML = `
            
<button type="button"
                id="qaNewChat">
                New chat
            </button>

            <button type="button"
                id="qaExpand">
                Expand
            </button>
        `;

        panel.querySelector(".qa-header")
            .after(tools);

        panel.querySelector(".qa-title")
            .textContent = "Quant AI";

        
tools.querySelector("#qaExpand")
            .addEventListener("click",()=>{

                const expanded =
                    panel.classList.toggle(
                        "qa-expanded"
                    );

                tools.querySelector("#qaExpand")
                    .textContent =
                        expanded ? "Minimize" : "Expand";
            });

        tools.querySelector("#qaNewChat")
            .addEventListener("click",()=>{

                if(busy || aiLoading) return;

                archiveChat();
                currentChatId = null;

                try{
                    localStorage.removeItem(
                        "quantActiveChatV171"
                    );
                }catch(e){}

                conversation = [];
                activeResearchCompanies = [];
                selectedCompany = null;
                lastTopic = "";
                chatLanguage = "english";
                try {
                    localStorage.removeItem("quantChatV166");
                } catch(e) {}

                messages.replaceChildren();
                updateResearchWorkspace();
                libraryPanel.hidden = true;

                addMessage(
                    "New research conversation. Ask about an IPO or financial concept."
                );
            });


        /* V168 AUTO AI */

        
let pending

async function explain(q,basic){

 const t85=q.trim().toLowerCase()
  .replace(/[?!.]+$/,'')

 const hi85=hi806(q)

 if(/^(what is |explain |define )?subscription( kya hai| samjhao)?$/.test(t85))
  return hi85
   ?'5x subscription mein 100 shares ke liye 500 shares ki bids aayi hain. Allotment pakka nahi hai.'
   :'At 5x subscription, investors bid for 500 shares per 100 offered. Allotment is not guaranteed.'

 const term=t85.match(
  /^(?:what is |explain )?(qib|nii|retail)(?: kya hai)?$/
 )

 if(term)return ({
  qib:'Qualified institutional buyers',
  nii:'Non-institutional investors',
  retail:'Retail individual investors'
 })[term[1]]+(hi85
  ?' ke liye 2x ka matlab hai ki reserved shares se dugni demand hai.'
  :' at 2x means bids total twice the shares reserved for this category.')

 if(/^(list |show |show me )?(open|upcoming) ipos?( today| batao)?$/.test(t85)){

  const open=t85.includes('open')

  const rows=Array.from(
   window.rows75?.values()||[],
   x=>x.item
  ).filter(i=>open
   ?['open','closing_soon'].includes(getCurrentIPOStatus(i))
   :getCurrentIPOStatus(i)==='upcoming'
  )

  if(!rows.length)
   return hi85
    ?'Is filter mein matching IPO nahi mila. All filter check karo.'
    :'No match in this market view. Check the All filter and feed status.'

  return (
   hi85
   ?'Current market view mein'
   :'Current market view'
  )+'\n'+rows.map(i=>

   i.company+' - '+

   (open
    ?(hi85?'band hoga ':'closes ')
    :(hi85?'khulega ':'opens ')
   )+

   ((open?i.close_date:i.open_date)||'TBD')

  ).join('\n')
 }



 const h=hi806(q)

 chatLanguage=h?"hinglish":"english"

 if(/^(?:(?:what is|explain|define|meaning of)\s+)?gmp(?:\s+(?:kya hai|meaning|ka matlab kya hai|samjhao|kya hota hai))?[?!. ]*$/i.test(q.trim())){

  return h
   ? "GMP ka matlab Grey Market Premium hai. Yeh IPO ke issue price aur unofficial grey market price ka difference hota hai. Isse listing gain ki guarantee nahi milti."
   : "GMP stands for Grey Market Premium. It is the difference between the unofficial grey market price and the IPO issue price. It does not guarantee a listing gain."
 }


 if(q.length>600)return basic


pending=new AbortController()

 const timer=setTimeout(
    ()=>pending.abort('timeout'),
    23000
 )

 try{

  const r=await fetch('/quant79',{
   method:'POST',

   headers:{
    'Content-Type':'application/json'
   },

   body:JSON.stringify({
    q,
    data:String(basic||'').slice(0,2200)
   }),

   signal:pending.signal
  })

  if(!r.ok)throw Error(String(r.status))

  const x=await r.json()

  
  if(
   !x.answer ||
   /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(x.answer)
  )throw Error('Unsupported response script')


  return 'Quant AI\n\n'+x.answer
}catch(e){

  if(pending.signal.reason==='stop')
    return 'Stopped.'

  return (
    e.message==='429'
     ?(h?'Ek minute baad dobara poochiye.':'Please try again in a minute.')
     :(h?'Filhaal available research neeche hai.':'Available research is shown below.')
  )+'\n\n'+basic

 }finally{

  clearTimeout(timer)
  pending=null
 }
}

const stopButton = document.createElement("button");

        stopButton.type = "button";
        stopButton.textContent = "Stop";
        stopButton.id = "qaStopGeneration";
        stopButton.disabled = true;

        tools.appendChild(stopButton);

        stopButton.addEventListener("click",()=>{

            pending?.abort('stop')
});
const copyButton = document.createElement("button");

        copyButton.type = "button";
        copyButton.textContent = "Copy";

        tools.appendChild(copyButton);

        copyButton.addEventListener("click",async()=>{

            const replies = panel.querySelectorAll(
                ".qa-message:not(.user)"
            );

            const last = replies[replies.length-1];

            if(!last) return;

            try{
                await navigator.clipboard.writeText(
                    last.textContent
                );

                copyButton.textContent = "Copied";

                setTimeout(()=>{
                    copyButton.textContent = "Copy";
                },1500);

            }catch(e){
                copyButton.textContent = "Copy unavailable";
            }
        });





        const messages = panel.querySelector(".qa-messages");
        const input = panel.querySelector("textarea");
        const submit = panel.querySelector('[type="submit"]');

        let busy = false;

        input.addEventListener("input",()=>{

            input.style.height = "auto";

            input.style.height =
                Math.min(input.scrollHeight,120) + "px";
        });

        input.addEventListener("keydown",event=>{

            if(event.key === "Enter" &&
               !event.shiftKey &&
               !event.isComposing){

                event.preventDefault();

                if(!busy){
                    panel.querySelector(".qa-form")
                        .requestSubmit();
                }
            }
        });



        const researchWorkspace =
            document.createElement("div");

        researchWorkspace.className = "qa-research-workspace";
        researchWorkspace.hidden = true;

        const companyCard = document.createElement("div");
        companyCard.className = "qa-company-card";

        const followups = document.createElement("div");
        followups.className = "qa-followups";

        researchWorkspace.append(companyCard,followups);

        panel.querySelector(".qa-form")
            .before(researchWorkspace);

        function updateResearchWorkspace(){

            const row = selectedCompany;

            researchWorkspace.hidden = !row;
            companyCard.replaceChildren();
            followups.replaceChildren();

            if(!row) return;

            const heading = document.createElement("div");
            heading.className = "qa-company-heading";
            heading.textContent = companyName(row);

            const note = document.createElement("div");
            note.className = "qa-company-note";
            note.textContent = "Recorded IPO information";

            const grid = document.createElement("div");
            grid.className = "qa-company-grid";

            const lot = validFact(row.price) &&
                        validFact(row.lot_size)
                ? formatINR(Number(row.price)*
                            Number(row.lot_size))
                : "Unavailable";

            const metrics = [
                ["Issue price",money(row.price)],
                ["Issue size",value(row.ipo_size)],
                ["Lot size",value(row.lot_size)],
                ["Lot value",lot]
            ];

            for(const [label,val] of metrics){

                const card = document.createElement("div");
                card.className = "qa-metric";

                const key = document.createElement("small");
                key.textContent = label;

                const data = document.createElement("strong");
                data.textContent = val;

                card.append(key,data);
                grid.appendChild(card);
            }

            companyCard.append(heading,note,grid);

            /* V172 INLINE RESEARCH */

            const replies = messages.querySelectorAll(
                ".qa-message:not(.user)"
            );

            const latest = replies[replies.length-1];

            if(latest){
                latest.after(researchWorkspace);
            }


            const suggestions = [
                ["Financials","Show its financials"],
                ["Valuation","Explain its valuation"],
                ["Subscription","Show its subscription"],
                ["Dates","Show its listing date"],
                ["GMP","Show its GMP"],
                ["GMP history","Show GMP history"],
                ["Subscription trend","Show subscription history"],
                ["Timeline","Show timeline"],
                ["Coverage","Show research coverage"],
                ["Sources","Show data sources"]
            ];

            for(const [label,query] of suggestions){

                const button = document.createElement("button");

                button.type = "button";
                button.textContent = label;

                button.addEventListener("click",()=>{
                    ask(query);
                });

                followups.appendChild(button);
            }
        }

        const libraryKey = "quantAIChatLibraryV170";

        let currentChatId = null;

        try{
            currentChatId =
                localStorage.getItem("quantActiveChatV171");
        }catch(e){}

        function readLibrary(){

            try{

                const records = JSON.parse(
                    localStorage.getItem(libraryKey)||"[]"
                );

                return Array.isArray(records)
                    ? records : [];

            }catch(e){
                return [];
            }
        }

        function writeLibrary(records){

            try{
                localStorage.setItem(
                    libraryKey,
                    JSON.stringify(records.slice(0,25))
                );
            }catch(e){}
        }

        function archiveChat(){

            const records = [
                ...messages.querySelectorAll(".qa-message")
            ].slice(-40).map(element=>({
                text:element.textContent,
                user:element.classList.contains("user")
            }));

            const first = records.find(r=>r.user);

            if(!first) return;

            if(!currentChatId)
                currentChatId = Date.now().toString(36);

            try{
                localStorage.setItem(
                    "quantActiveChatV171",
                    currentChatId
                );
            }catch(e){}

            const library = readLibrary();

            const old = library.find(
                item=>item.id===currentChatId
            );

            const entry = {
                id:currentChatId,
                title:old?.title||first.text.slice(0,55),
                date:new Date().toISOString(),
                records,
                company:selectedCompany?.company||null,
                language:chatLanguage
            };

            writeLibrary([
                entry,
                ...library.filter(
                    item=>item.id!==currentChatId
                )
            ]);
        }

        const libraryPanel =
            document.createElement("div");

        libraryPanel.className = "qa-library";
        libraryPanel.hidden = true;

        tools.after(libraryPanel);

        const historyButton =
            document.createElement("button");

        historyButton.type = "button";
        historyButton.textContent = "Chats";

        tools.appendChild(historyButton);

        function renderLibrary(){

            libraryPanel.replaceChildren();

            const title = document.createElement("strong");
            title.textContent = "Saved conversations";

            libraryPanel.appendChild(title);

            const library = readLibrary();

            if(!library.length){

                const empty = document.createElement("p");
                empty.textContent = "No saved conversations.";

                libraryPanel.appendChild(empty);
            }

            for(const item of library){

                const row = document.createElement("div");
                row.className = "qa-library-row";

                const open = document.createElement("button");
                open.textContent = item.title;

                open.addEventListener("click",async()=>{

                    if(busy) return;

                    busy = true;

                    try{

                        const rows = await loadData();

                        archiveChat();

                        currentChatId = item.id;

                        conversation = [];
                        lastTopic = "";

                        selectedCompany = rows.find(
                            r=>r.company===item.company
                        )||null;

                        activeResearchCompanies =
                            selectedCompany
                            ? [selectedCompany.company]
                            : [];

                        chatLanguage =
                            item.language||"english";

                        messages.replaceChildren();

                        item.records.forEach(record=>
                            addMessage(record.text,record.user)
                        );

                        libraryPanel.hidden = true;

                        updateResearchWorkspace();
                        saveChat();

                    }finally{
                        busy = false;
                    }
                });

                const rename = document.createElement("button");
                rename.textContent = "Rename";

                rename.addEventListener("click",()=>{

                    const name = prompt(
                        "Conversation name",item.title
                    );

                    if(!name?.trim()) return;

                    writeLibrary(readLibrary().map(x=>
                        x.id===item.id
                        ? {...x,title:name.trim().slice(0,80)}
                        : x
                    ));

                    renderLibrary();
                });

                const remove = document.createElement("button");
                remove.textContent = "Delete";

                remove.addEventListener("click",()=>{

                    if(!confirm("Delete this saved conversation?"))
                        return;

                    writeLibrary(readLibrary().filter(
                        x=>x.id!==item.id
                    ));

                    renderLibrary();
                });

                row.append(open,rename,remove);
                libraryPanel.appendChild(row);
            }
        }

        historyButton.addEventListener("click",()=>{

            libraryPanel.hidden = !libraryPanel.hidden;

            if(!libraryPanel.hidden)
                renderLibrary();
        });


        function visualElement(tag,cls,text){

            const element = document.createElement(tag);

            if(cls) element.className = cls;

            if(text!==undefined)
                element.textContent = text;

            return element;
        }

        function renderResearchChart(box,data){

            const title = visualElement(
                "strong","qa-chart-title",data.title
            );

            const controls = visualElement(
                "div","qa-chart-controls"
            );

            const category = document.createElement(
                "select"
            );

            data.series.forEach((s,i)=>{

                const option = document.createElement(
                    "option"
                );

                option.value = i;
                option.textContent = s.label;

                category.appendChild(option);
            });

            const range = document.createElement(
                "select"
            );

            [
                ["30","Last 30 observations"],
                ["100","Last 100 observations"],
                ["all","All observations"]
            ].forEach(([v,label])=>{

                const option = document.createElement(
                    "option"
                );

                option.value = v;
                option.textContent = label;

                range.appendChild(option);
            });

            range.value = "100";

            controls.append(category,range);

            const stats = visualElement(
                "div","qa-chart-stats"
            );

            const canvas = document.createElement(
                "canvas"
            );

            canvas.width = 720;
            canvas.height = 310;

            canvas.className = "qa-history-canvas";

            canvas.setAttribute(
                "aria-label",data.title
            );

            const tooltip = visualElement(
                "div","qa-chart-tooltip",
                "Move across the chart to inspect observations."
            );

            box.append(
                title,controls,stats,canvas,tooltip
            );

            const ctx = canvas.getContext("2d");

            if(!ctx) return;

            let displayed = [];
            let positions = [];

            function format(n){

                return data.unit==="INR"
                    ? formatINR(n)
                    : n.toFixed(2)+"x";
            }

            function draw(active=-1){

                const all = data.series[
                    Number(category.value)||0
                ].points;

                displayed = range.value==="all"
                    ? all
                    : all.slice(-Number(range.value));

                if(!displayed.length) return;

                const values =
                    displayed.map(p=>p.value);

                const low = Math.min(...values);
                const high = Math.max(...values);

                const padding = high===low
                    ? Math.max(Math.abs(high)*.05,1)
                    : (high-low)*.1;

                const min = low-padding;
                const max = high+padding;

                const first = Date.parse(
                    displayed[0].time
                );

                const last = Date.parse(
                    displayed[displayed.length-1].time
                );

                const left = 70;
                const right = 695;
                const top = 25;
                const bottom = 255;

                positions = displayed.map(p=>({

                    x:last===first
                        ? (left+right)/2
                        : left+
                          (Date.parse(p.time)-first)/
                          (last-first)*(right-left),

                    y:bottom-
                        (p.value-min)/(max-min)*
                        (bottom-top)
                }));

                ctx.clearRect(0,0,720,310);

                ctx.font = "16px sans-serif";
                ctx.textAlign = "left";

                for(let i=0;i<=4;i++){

                    const y = top+
                        i*(bottom-top)/4;

                    ctx.strokeStyle = "#ffffff16";
                    ctx.lineWidth = 1;

                    ctx.beginPath();
                    ctx.moveTo(left,y);
                    ctx.lineTo(right,y);
                    ctx.stroke();

                    ctx.fillStyle = "#a9b7ca";

                    ctx.fillText(
                        (max-i*(max-min)/4).toFixed(1),
                        3,y+5
                    );
                }

                ctx.strokeStyle = "#dfbc78";
                ctx.lineWidth = 3;
                ctx.lineJoin = "round";

                ctx.beginPath();

                positions.forEach((p,i)=>{

                    if(i===0)
                        ctx.moveTo(p.x,p.y);

                    else ctx.lineTo(p.x,p.y);
                });

                ctx.stroke();

                ctx.fillStyle = "#dfbc78";

                if(positions.length<=100){

                    positions.forEach(p=>{

                        ctx.beginPath();
                        ctx.arc(p.x,p.y,3,0,Math.PI*2);
                        ctx.fill();
                    });
                }

                if(active>=0 && positions[active]){

                    const p = positions[active];

                    ctx.strokeStyle = "#d8e0ed66";
                    ctx.lineWidth = 1;

                    ctx.beginPath();
                    ctx.moveTo(p.x,top);
                    ctx.lineTo(p.x,bottom);
                    ctx.stroke();

                    ctx.fillStyle = "#f5d28d";

                    ctx.beginPath();
                    ctx.arc(p.x,p.y,6,0,Math.PI*2);
                    ctx.fill();
                }

                ctx.fillStyle = "#a9b7ca";

                ctx.fillText(
                    new Date(first)
                        .toLocaleDateString("en-IN",{
                            timeZone:"Asia/Kolkata"
                        }),
                    left,288
                );

                ctx.textAlign = "right";

                ctx.fillText(
                    new Date(last)
                        .toLocaleDateString("en-IN",{
                            timeZone:"Asia/Kolkata"
                        }),
                    right,288
                );

                stats.textContent =
                    "Latest: "+
                    format(values[values.length-1])+
                    "  |  High: "+format(high)+
                    "  |  Low: "+format(low)+
                    "  |  "+values.length+" observations";
            }

            function inspect(event){

                if(!positions.length) return;

                const rect =
                    canvas.getBoundingClientRect();

                if(!rect.width) return;

                const x =
                    (event.clientX-rect.left)/
                    rect.width*canvas.width;

                let closest = 0;

                positions.forEach((p,i)=>{

                    if(Math.abs(p.x-x)<
                       Math.abs(positions[closest].x-x)){

                        closest = i;
                    }
                });

                const point = displayed[closest];

                tooltip.textContent =
                    format(point.value)+" | "+
                    new Date(point.time)
                        .toLocaleString("en-IN",{
                            timeZone:"Asia/Kolkata"
                        })+" IST";

                draw(closest);
            }

            canvas.addEventListener(
                "pointermove",inspect
            );

            canvas.addEventListener(
                "pointerdown",inspect
            );

            canvas.addEventListener(
                "pointerleave",()=>draw()
            );

            category.addEventListener(
                "change",()=>{

                    tooltip.textContent =
                        "Select an observation.";

                    draw();
                }
            );

            range.addEventListener(
                "change",()=>{

                    tooltip.textContent =
                        "Select an observation.";

                    draw();
                }
            );

            draw();
        }

        function renderResearchVisual(reply){

            const data = researchVisual;

            researchVisual = null;

            if(!data) return;

            const box = visualElement(
                "div","qa-visual"
            );

            if(data.type==="table"){

                const scroll = visualElement(
                    "div","qa-table-scroll"
                );

                const table = visualElement(
                    "table","qa-compare-table"
                );

                const head =
                    table.createTHead().insertRow();

                data.headings.forEach(label=>

                    head.appendChild(
                        visualElement("th","",label)
                    )
                );

                const body = table.createTBody();

                data.rows.forEach(record=>{

                    const row = body.insertRow();

                    record.forEach(val=>{

                        row.insertCell().textContent =
                            val;
                    });
                });

                scroll.appendChild(table);

                box.append(
                    scroll,
                    visualElement(
                        "small","qa-chart-note",data.note
                    )
                );
            }

            if(data.type==="timeline"){

                data.items.forEach(([label,date])=>{

                    const item = visualElement(
                        "div","qa-timeline-item"
                    );

                    item.append(
                        visualElement("strong","",label),
                        visualElement("span","",date)
                    );

                    box.appendChild(item);
                });
            }

            if(data.type==="coverage"){

                const available =
                    data.checks.filter(x=>x[1]).length;

                const progress =
                    document.createElement("progress");

                progress.max = data.checks.length;
                progress.value = available;

                progress.className = "qa-coverage-progress";

                box.appendChild(progress);

                data.checks.forEach(([label,ok])=>{

                    const item = visualElement(
                        "div","qa-coverage-row"
                    );

                    item.append(
                        visualElement("span","",label),
                        visualElement(
                            "strong",
                            ok?"qa-available":"qa-missing",
                            ok?"Available":"Missing"
                        )
                    );

                    box.appendChild(item);
                });
            }

            if(data.type==="chart"){

                renderResearchChart(box,data);
            }

            reply.appendChild(box);
        }


        function saveChat(){

            try{

                const records =
                    [...messages.querySelectorAll(".qa-message")]
                    .slice(-40)
                    .map(element=>({
                        text:element.textContent,
                        user:element.classList.contains("user")
                    }));

                localStorage.setItem(
                    "quantChatV166",
                    JSON.stringify({
                        records,
                        company:selectedCompany?.company || null,
                        language:chatLanguage
                    })
                );

            }catch(e){}
        }

        async function restoreChat(){

            try{

                const saved = JSON.parse(
                    localStorage.getItem("quantChatV166")
                    || "null"
                );

                if(!saved || !saved.records?.length)
                    return;

                messages.replaceChildren();

                saved.records.forEach(record=>
                    addMessage(record.text,record.user)
                );

                chatLanguage =
                    saved.language || "english";

                if(saved.company){

                    const rows = await loadData();

                    selectedCompany = rows.find(
                        row=>row.company === saved.company
                    ) || null;
                }

            }catch(e){}
        }

        restoreChat().then(()=>{
            updateResearchWorkspace();
        });



        function addMessage(text,user=false){

            const element = document.createElement("div");

            element.className = "qa-message" +
                (user ? " user" : "");

            element.textContent = text;

            messages.appendChild(element);
            messages.scrollTop = messages.scrollHeight;

            return element;
        }

        async function ask(query){

            query = query.trim();

            if(!query || busy) return;

            busy = true;
            submit.disabled = true;

            stopButton.disabled = false;
            submit.textContent = "Wait";


            addMessage(query,true);

            const reply = addMessage(
                "Checking available information..."
            );

            try {
                researchVisual = null;

                reply.textContent =
                    await explain(query,await conversationalAnswer(query,reply));

                renderResearchVisual(reply);
            } catch(error){
                reply.textContent =
                    "Unable to complete this request. Try a shorter question.";
            } finally {
                busy = false;
                submit.disabled = false;

                stopButton.disabled = true;
                submit.textContent = "Ask";

                messages.scrollTop = messages.scrollHeight;
                updateResearchWorkspace();
                saveChat();
                archiveChat();
            }
        }

        function toggle(open){
            panel.hidden = !open;
            launcher.setAttribute("aria-expanded",String(open));


            if(open){

                input.focus();

                }
else (document.getElementById("iq280Prompt") || launcher).focus();
        }

        window.IPOQuantChat = {
            open:()=>toggle(true),
            send:query=>{ if(busy) return false; toggle(true); ask(String(query)); return true; }
        };

        launcher.addEventListener("click",()=>{
            toggle(panel.hidden);
        });

        panel.querySelector(".qa-close")
            .addEventListener("click",()=>toggle(false));

        panel.addEventListener("keydown",event=>{
            if(event.key === "Escape") toggle(false);
        });

        panel.querySelector(".qa-form")
            .addEventListener("submit",event=>{
                event.preventDefault();
                const query = input.value;
                input.value = ""; input.style.height = "auto";
                ask(query);
            });

        panel.querySelectorAll(".qa-suggestions button")
            .forEach(button=>{
                button.addEventListener("click",()=>{
                    ask(button.textContent);
                });
            });
    }

    if(document.readyState === "loading"){
        document.addEventListener("DOMContentLoaded",start);
    }else{
        start();
    }

})();
