
(function(){

    "use strict";

    const number = v =>
        v == null || typeof v === "boolean" ||
        String(v).trim() === ""
        ? null
        : Number.isFinite(Number(v))
            ? Number(v) : null;

    const ratio = (a,b) => {
        a=number(a);
        b=number(b);
        return a!==null && b!==null && b>0
            ? a/b:null;
    };

    const growth = (current,previous) => {
        const r=ratio(current,previous);
        return r===null?null:(r-1)*100;
    };

    const percent = (a,b) => {
        const r=ratio(a,b);
        return r===null?null:r*100;
    };

    function annual(fin){

        const rows=Array.isArray(fin?.financials)
            ? fin.financials:[];

        const valid=rows.filter(r=>
            r.period_type==="annual" &&
            /^FY\s+\d{4}$/.test(r.period||"")
        );

        return valid.filter(r=>
            valid.filter(x=>x.period===r.period).length===1
        ).sort((a,b)=>
            Number(b.period.slice(-4))-
            Number(a.period.slice(-4))
        );
    }

    function analyze(fin){

        const rows=annual(fin);
        const current=rows[0]||{};
        const previous=rows[1]||{};

        const consecutive=
            current.period && previous.period &&
            Number(current.period.slice(-4))-
            Number(previous.period.slice(-4))===1;

        const v=fin?.valuation||{};
        const health=fin?.financial_health?.metrics||{};

        const flags=[];
        const observations=[];

        const pat=number(current.pat);
        const oldPAT=number(previous.pat);
        const ocf=number(current.operating_cash_flow);
        const capex=number(current.capex);
        const debt=number(current.borrowings);

        const incomeGrowth=consecutive
            ? growth(current.total_income,previous.total_income)
            : null;

        const debtGrowth=consecutive
            ? growth(debt,previous.borrowings)
            : null;

        const margin=percent(current.pat,current.revenue);
        const oldMargin=percent(previous.pat,previous.revenue);

        if(pat!==null && pat<0)
            flags.push("Latest annual period reports a net loss.");

        if(consecutive && pat!==null &&
           oldPAT!==null && oldPAT<0 && pat<oldPAT)
            flags.push("Annual net loss has widened.");

        if(debtGrowth!==null && debtGrowth>0)
            observations.push("Annual borrowings increased.");

        if(debtGrowth!==null && incomeGrowth!==null &&
           debtGrowth>incomeGrowth)
            flags.push("Borrowings grew faster than total income.");

        if(consecutive && margin!==null &&
           oldMargin!==null && margin<oldMargin)
            flags.push("Net profit margin declined.");

        if(ocf!==null && ocf<0)
            flags.push("Operating cash flow is negative.");

        if(pat!==null && pat>0 && ocf!==null && ocf<0)
            flags.push("Reported profit is not supported by positive operating cash flow.");

        const metrics={
            income_growth:incomeGrowth,
            debt_growth:debtGrowth,
            pat_margin:margin,
            pat_to_income:percent(current.pat,current.total_income),
            debt_equity:ratio(debt,current.net_worth),
            cash_conversion:ratio(ocf,pat),
            free_cash_flow:
                ocf!==null && capex!==null && capex>=0
                    ? ocf-capex:null,
            pe:number(v.pe_post_issue),
            pb:number(v.pbv),
            roce:number(v.ro_ce),
            roic:number(health.roic),
            historical_peg:number(health.historical_peg),
            interest_coverage:number(health.interest_coverage)
        };

        const available=Object.values(metrics)
            .filter(x=>x!==null).length;

        return {
            period:current.period||null,
            metrics,
            flags,
            observations,
            coverage:{
                available,
                total:Object.keys(metrics).length,
                percentage:available/Object.keys(metrics).length*100
            },
            source:fin?.source||null,
            source_url:fin?.source_url||null,
            independently_verified:false,
            peers:Array.isArray(fin?.peer_valuation?.peers)
                ? fin.peer_valuation.peers:[],
            document:fin?.document_evidence||null,
            proceeds:fin?.ipo_proceeds||null,
            promoters:fin?.promoter_shareholding||null
        };
    }

    function calculate(type,a,b){

        const r=ratio(a,b);

        if(r===null) return null;

        switch(type){

            case "PE":
            case "PEG":
            case "PB":
            case "DE":
                return r;

            case "ROIC":
            case "ROCE":
            case "ROE":
            case "MARGIN":
                return r*100;

            default:
                return null;
        }
    }

    function historical(data){

        const rows=Array.isArray(data?.records)
            ? data.records:[];

        const valid=rows.filter(r=>
            number(r.estimated_return_pct)!==null &&
            number(r.actual_open_return_pct)!==null
        );

        const errors=valid.map(r=>
            Math.abs(
                number(r.estimated_return_pct)-
                number(r.actual_open_return_pct)
            )
        ).sort((a,b)=>a-b);

        const count=errors.length;

        return {
            matched:count,
            total:number(data?.total_outcomes),
            coverage:percent(count,data?.total_outcomes),
            mae:count
                ? errors.reduce((a,b)=>a+b,0)/count:null,
            median_error:count
                ? (errors[Math.floor((count-1)/2)]+
                   errors[Math.floor(count/2)])/2:null,
            direction_accuracy:count
                ? valid.filter(r=>
                    Math.sign(number(r.estimated_return_pct))===
                    Math.sign(number(r.actual_open_return_pct))
                ).length/count*100:null,
            independently_verified:false
        };
    }

    window.IPOQuantFundamentals=Object.freeze({
        analyze,
        annual,
        calculate,
        historical
    });

})();
