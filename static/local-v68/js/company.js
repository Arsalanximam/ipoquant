
// V79 FINANCIAL OBSERVATIONS

function renderFinancialObservationsV79(financials){

    const health = financials?.financial_health;
    const m = health?.metrics;

    if(!m) return "";

    function num(key){

        const value = m[key];

        if(value===null || value===undefined || value===""){
            return null;
        }

        const n = Number(value);

        return Number.isFinite(n) ? n : null;
    }

    const fmt = n => Number(n).toFixed(2);

    const signed = n =>
        (n>0?"+":"")+fmt(n)+"%";

    const observations = [];

    const revenue = num("revenue_growth");
    const income = num("income_growth");
    const pat = num("pat_growth");
    const debt = num("debt_growth");

    const incomeGrowth = revenue ?? income;

    const incomeLabel = revenue!==null
        ? "Revenue" : "Total income";

    if(incomeGrowth!==null && pat!==null){

        observations.push([
            "Income and profitability",
            incomeLabel+" changed by "+signed(incomeGrowth)+
            ", while profit after tax changed by "+signed(pat)+
            ". The growth-rate difference is "+
            fmt(pat-incomeGrowth)+" percentage points."
        ]);
    }

    const patMargin = num("pat_margin");
    const incomeMargin = num("pat_margin_on_total_income");

    if(patMargin!==null){

        observations.push([
            "Net profit margin",
            "PAT represents "+fmt(patMargin)+
            "% of revenue in the latest reported period."
        ]);

    }else if(incomeMargin!==null){

        observations.push([
            "Net profit margin",
            "PAT represents "+fmt(incomeMargin)+
            "% of total income in the latest reported period."
        ]);
    }

    const incomeCagr = num("income_cagr");
    const revenueCagr = num("revenue_cagr");
    const patCagr = num("pat_cagr");

    const growth = revenueCagr ?? incomeCagr;

    if(growth!==null && patCagr!==null){

        observations.push([
            "Long-term financial growth",
            (revenueCagr!==null?"Revenue":"Total income")+
            " CAGR is "+signed(growth)+
            ", compared with PAT CAGR of "+signed(patCagr)+"."
        ]);
    }

    if(debt!==null && pat!==null){

        observations.push([
            "Borrowings and earnings",
            "Borrowings changed by "+signed(debt)+
            " while PAT changed by "+signed(pat)+
            ". These figures describe changes in debt and earnings, "+
            "not the company's ability to repay debt."
        ]);
    }

    const de = num("calculated_debt_equity");

    if(de!==null){

        observations.push([
            "Capital structure",
            "Calculated debt-to-equity ratio is "+fmt(de)+
            "x, equivalent to "+fmt(de*100)+
            " units of debt per 100 units of equity."
        ]);
    }

    const roe = num("calculated_roe");
    const roce = num("reported_roce");
    const roic = num("roic");

    const efficiency = [];

    if(roe!==null) efficiency.push("ROE: "+fmt(roe)+"%");
    if(roce!==null) efficiency.push("Reported ROCE: "+fmt(roce)+"%");
    if(roic!==null) efficiency.push("ROIC: "+fmt(roic)+"%");

    if(efficiency.length){

        observations.push([
            "Capital efficiency",
            efficiency.join(" | ")+
            ". These ratios measure different aspects of capital efficiency."
        ]);
    }

    const premium = num("peer_pe_premium_pct");

    if(premium!==null){

        observations.push([
            "Relative valuation",
            premium===0
                ? "P/E equals the recorded peer median."
                : "P/E is "+fmt(Math.abs(premium))+"% "+
                  (premium>0?"above":"below")+
                  " the recorded peer median. "+
                  "Peer reporting-period comparability may be unverified."
        ]);
    }

    if(!observations.length) return "";

    return `
        <div class="block iv79-observations">
            <p class="block-title">Financial Performance Insights</p>

            <div class="section-subtitle">
                Based on available reported financial metrics
            </div>

            ${observations.map(([title,description])=>`
                <div class="iv79-observation">
                    <strong>${escapeHTML(title)}</strong>
                    <p>${escapeHTML(description)}</p>
                </div>
            `).join("")}

            <small style="opacity:.65">
                Missing metrics are omitted.
                Financial figures are not independently verified.
            </small>
        </div>
    `;
}






function renderBusinessRiskIntelligence(risk) {

    if (!risk?.available) return "";

    const categories = risk.categories || [];

    return `
    <div style="margin:20px 0">

        <h3 style="font-size:16px;margin-bottom:12px">
            Business Risk Intelligence
        </h3>

        <div style="
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(130px,1fr));
            gap:10px;
            margin-bottom:15px">

            ${[
                ["Categories Examined", risk.total_categories],
                ["Evidence Detected", risk.categories_detected],
                ["Not Detected",
                    risk.total_categories - risk.categories_detected]
            ].map(([label,value]) => `
                <div style="
                    border:1px solid var(--border,rgba(128,128,128,.2));
                    padding:14px;
                    border-radius:10px">

                    <div style="font-size:11px;opacity:.7">
                        ${label}
                    </div>

                    <div style="font-size:24px;font-weight:700">
                        ${escapeHTML(String(value))}
                    </div>
                </div>
            `).join("")}

        </div>

        ${categories.map(row => {

            const detected =
                row.status === "evidence_detected";

            const color = detected
                ? "#d97706"
                : "#64748b";

            return `
            <details style="
                border:1px solid var(--border,rgba(128,128,128,.2));
                border-radius:8px;
                padding:12px;
                margin-bottom:8px">

                <summary style="cursor:pointer">

                    <span style="font-weight:600">
                        ${escapeHTML(row.label)}
                    </span>

                    <span style="
                        float:right;
                        font-size:11px;
                        color:${color}">

                        ${detected
                            ? row.evidence_count + " matches"
                            : "Not detected"}

                    </span>

                </summary>

                <p style="font-size:12px;opacity:.75">
                    Distinct PDF pages: ${row.distinct_pages}
                </p>

                ${(row.evidence || []).map(item => `

                    <div style="
                        margin-top:10px;
                        padding:12px;
                        border-radius:6px;
                        background:rgba(128,128,128,.06)">

                        <strong style="font-size:12px">
                            PDF Page ${escapeHTML(String(item.pdf_page))}
                        </strong>

                        <p style="font-size:12px;color:#d97706">
                            Matched term:
                            ${escapeHTML(item.matched_term || "")}
                        </p>

                        <p style="font-size:12px;line-height:1.7">
                            ${escapeHTML(item.excerpt || "")}
                        </p>

                    </div>

                `).join("") || `
                    <p style="font-size:12px">
                        No matching evidence in extracted excerpts.
                    </p>
                `}

            </details>`;

        }).join("")}

        <p style="font-size:11px;opacity:.7;line-height:1.6">
            Evidence matches do not establish severity.
            Missing evidence does not establish absence of risk.
            Results require contextual verification.
        </p>

    </div>`;
}


const NEWS_EVENT_LABELS = {
    subscription: "Subscription",
    business_expansion: "Business Expansion",
    valuation: "Valuation",
    anchor_investment: "Anchor Investment",
    ipo_details: "IPO Details",
    brokerage_coverage: "Brokerage Coverage",
    grey_market: "GMP Updates",
    financial_performance: "Financial Performance",
    regulatory: "Regulatory",
    general: "General"
};




function renderMarketAnomalies(data) {

    return `
        <div class="hist-panel" style="width:100%;margin:18px 0">
            <div class="hist-header">
                <div>
                    <h2>Market Anomaly Intelligence</h2>
                    <div class="hist-muted">
                        Statistical screening and data-quality alerts
                    </div>
                </div>

                <button type="button"
                    data-company="${String(data.company || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}"
                    onclick="loadMarketAnomalies(this)">
                    Scan Anomalies
                </button>
            </div>

            <div class="anomaly-output"></div>
        </div>
    `;
}

async function loadMarketAnomalies(button) {

    const panel = button.closest(".hist-panel");
    const output = panel.querySelector(".anomaly-output");

    const safe = value => String(value ?? "")
        .replace(/[&<>"']/g, c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[c]);

    button.disabled = true;
    button.textContent = "Scanning...";
    output.textContent = "Analyzing historical observations...";

    try {

        const response = await fetch(
            "/api/ipo/" +
            encodeURIComponent(button.dataset.company) +
            "/anomalies",
            {signal: AbortSignal.timeout(20000)}
        );

        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }

        const data = await response.json();

        const labels = {
            large_relative_movement: "Large GMP movement",
            statistical_outlier: "Statistical GMP outlier",
            large_relative_change: "Large subscription change",
            subscription_decrease: "Subscription decrease",
            source_disagreement: "Source disagreement"
        };

        const metric = (label, value) => `
            <div class="hist-card">
                <div class="hist-muted">${safe(label)}</div>
                <div class="hist-value">${safe(value)}</div>
            </div>
        `;

        const events = (data.anomalies || []).map(event => `
            <div class="hist-warning">
                <strong>
                    ${safe(labels[event.event] || event.event)}
                </strong>

                <div style="margin-top:8px">
                    ${Object.entries(event.details || {})
                        .map(([key, value]) => `
                            <div>
                                ${safe(key.replace(/_/g, " "))}:
                                ${safe(value)}
                            </div>
                        `).join("")}
                </div>

                <div class="hist-muted">
                    Independently verified: No
                </div>
            </div>
        `).join("");

        output.innerHTML = `
            <div class="hist-grid">
                ${metric("Historical snapshots", data.snapshot_count)}
                ${metric("GMP observations", data.gmp_observations)}
                ${metric("Subscription observations",
                    data.subscription_observations)}
                ${metric("Anomalies detected", data.anomaly_count)}
                ${metric("Source agreement",
                    data.source_agreement || "Unavailable")}
            </div>

            ${events || `
                <div class="hist-card">
                    ${data.available
                        ? "No anomalies detected under current screening rules."
                        : "Insufficient historical observations."}
                </div>
            `}

            <div class="hist-section">
                <h3>Data Quality Warnings</h3>

                ${(data.source_validation_warnings || [])
                    .map(w => `
                        <div class="hist-warning">${safe(w)}</div>
                    `).join("") || `
                        <div class="hist-muted">
                            No recorded validation warnings.
                        </div>
                    `}
            </div>

            <p class="hist-muted">
                Latest observation:
                ${safe(data.latest_observation || "Unavailable")}
            </p>

            <details>
                <summary>Methodology and limitations</summary>

                ${(data.limitations || []).map(item => `
                    <p class="hist-muted">${safe(item)}</p>
                `).join("")}

                <p class="hist-muted">
                    No detected anomalies does not establish
                    that an IPO is low risk.
                </p>
            </details>
        `;

    } catch (error) {

        output.textContent =
            "Anomaly analysis unavailable: " + error.message;

    } finally {

        button.disabled = false;
        button.textContent = "Rescan Anomalies";
    }
}


function renderAIResearch(data) {

    const company = String(data.company || "")
        .replace(/[&<>"']/g, c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[c]);

    return `
        <section class="hist-panel">

            <div class="hist-header">

                <div>
                    <h2>AI Research Intelligence</h2>

                    <p class="hist-muted">
                        Evidence-based company research with
                        automatic deterministic fallback.
                    </p>
                </div>

                <button type="button"
                        data-company="${company}"
                        onclick="loadAIResearch(this)">
                    Generate Research
                </button>

            </div>

            <div class="ai-research-output"
                 aria-live="polite"></div>

        </section>
    `;
}


async function loadAIResearch(button) {

    const panel = button.closest(".hist-panel");
    const output = panel.querySelector(".ai-research-output");

    const safe = value => String(value ?? "")
        .replace(/[&<>"']/g, c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[c]);

    button.disabled = true;
    button.textContent = "Generating...";

    output.textContent = "Collecting research evidence...";

    try {

        const response = await fetch(
            "/api/ipo/" +
            encodeURIComponent(button.dataset.company) +
            "/ai-research",
            {
                method: "POST",
                signal: AbortSignal.timeout(240000)
            }
        );

        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }

        const data = await response.json();

        if (!data.available) {

            output.textContent =
                "Company research is unavailable.";

            return;
        }

        const structured = data.structured_research || {};

        const sections = (structured.sections || [])
            .map(section => `
                <div class="hist-section">

                    <h3>${safe(section.title)}</h3>

                    ${(section.statements || []).map(item => `
                        <p>${safe(
                            typeof item === "object"
                            ? JSON.stringify(item)
                            : item
                        )}</p>
                    `).join("")}

                </div>
            `).join("");

        output.innerHTML = `

            <div class="hist-grid">

                <div class="hist-card">
                    <div class="hist-muted">Research Mode</div>
                    <strong>
                        ${data.ai_generated
                            ? "AI Generated"
                            : "Deterministic"}
                    </strong>
                </div>

                <div class="hist-card">
                    <div class="hist-muted">Provider</div>
                    <strong>
                        ${safe(data.provider || "Local Engine")}
                    </strong>
                </div>

                <div class="hist-card">
                    <div class="hist-muted">Cache Status</div>
                    <strong>
                        ${data.cache_hit ? "Cache Hit" : "Not Reused"}
                    </strong>
                </div>

                <div class="hist-card">
                    <div class="hist-muted">External AI Requested</div>
                    <strong>
                        ${data.external_ai_requested ? "Yes" : "No"}
                    </strong>
                </div>

            </div>

            ${data.ai_generated ? `

                <div class="hist-section">
                    <h3>Generated Research Report</h3>

                    <div style="white-space:pre-wrap;line-height:1.7">
                        ${safe(data.report)}
                    </div>
                </div>

                <div class="hist-section">
                    <p>Model: ${safe(data.model)}</p>
                    <p>Input tokens: ${safe(data.input_tokens)}</p>
                    <p>Output tokens: ${safe(data.output_tokens)}</p>
                </div>

            ` : sections || `
                <pre style="white-space:pre-wrap">
                    ${safe(JSON.stringify(structured, null, 2))}
                </pre>
            `}

            ${data.validation ? `

                <details class="hist-section">

                    <summary>Validation Details</summary>

                    <p>
                        Numerical screening:
                        ${data.validation.passed
                            ? "Passed"
                            : "Failed"}
                    </p>

                    ${(data.validation.warnings || [])
                        .map(warning => `
                            <p>${safe(warning)}</p>
                        `).join("")}

                </details>

            ` : ""}

            <div class="hist-warning">
                Research is not independently verified.
                Numerical screening does not guarantee
                factual accuracy.
            </div>

        `;

    } catch (error) {

        output.textContent =
            "Research unavailable: " + error.message;

    } finally {

        button.disabled = false;
        button.textContent = "Refresh Research";
    }
}


function renderResearchNarrative(data) {

    return `

    <div class="block"
         data-narrative-company="${escapeHTML(String(data?.company || ""))}">

        <p class="block-title">
            Integrated Company Research
        </p>

        <p style="font-size:12px;opacity:.7">
            Financial performance, valuation context,
            company disclosures and recent news.
        </p>

        <button type="button"
            onclick="loadResearchNarrative(this)"
            style="
                padding:10px 16px;
                border-radius:8px;
                cursor:pointer">

            Generate Research Report

        </button>

        <div class="research-narrative-results"
             style="margin-top:15px">
        </div>

    </div>`;

}


async function loadResearchNarrative(button) {

    const panel = button.closest(
        "[data-narrative-company]"
    );

    const output = panel.querySelector(
        ".research-narrative-results"
    );

    button.disabled = true;
    button.textContent = "Generating report...";

    output.textContent =
        "Collecting financial, document and news intelligence.";

    try {

        const response = await fetch(
            "/api/ipo/" +
            encodeURIComponent(
                panel.dataset.narrativeCompany
            ) +
            "/research-narrative",
            {signal: AbortSignal.timeout(180000)}
        );

        if (!response.ok) {
            throw new Error("Research request failed");
        }

        const data = await response.json();

        if (!data.available) {

            output.textContent =
                "Insufficient research data available.";

            return;
        }

        const metrics = [
            [
                "Research Sections",
                data.section_count ?? "Unavailable"
            ],
            [
                "Module Coverage",
                data.research_coverage_pct == null
                    ? "Unavailable"
                    : data.research_coverage_pct + "%"
            ],
            [
                "Financial Completeness",
                data.financial_completeness_pct == null
                    ? "Unavailable"
                    : data.financial_completeness_pct + "%"
            ],
            [
                "Financial Metrics",
                (data.available_financial_metrics ?? 0) +
                "/" +
                (data.total_financial_metrics ?? 0)
            ]
        ];

        output.innerHTML = `

        <div style="
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(140px,1fr));
            gap:10px;
            margin-bottom:18px">

            ${metrics.map(([label,value]) => `

                <div style="
                    padding:15px;
                    border:1px solid var(--border,rgba(128,128,128,.2));
                    border-radius:10px">

                    <div style="font-size:11px;opacity:.7">
                        ${label}
                    </div>

                    <div style="
                        font-size:23px;
                        font-weight:700;
                        margin-top:6px">

                        ${escapeHTML(String(value))}

                    </div>

                </div>

            `).join("")}

        </div>

        ${(data.sections || []).map(section => {

            let sourceLink = "";

            try {

                const url = new URL(section.source);

                if (url.protocol === "https:") {
                    sourceLink = url.href;
                }

            } catch {}

            return `

            <div style="
                padding:16px;
                margin-bottom:12px;
                border:1px solid var(--border,rgba(128,128,128,.2));
                border-radius:10px">

                <div style="
                    font-size:14px;
                    font-weight:700;
                    margin-bottom:12px">

                    ${escapeHTML(section.title || "")}

                </div>

                ${(section.statements || []).map(statement => `

                    <div style="
                        font-size:13px;
                        line-height:1.7;
                        padding:5px 0">

                        &bull; ${escapeHTML(statement)}

                    </div>

                `).join("")}

                <div style="
                    font-size:11px;
                    opacity:.7;
                    margin-top:12px">

                    Source:

                    ${sourceLink ? `

                        <a href="${escapeHTML(sourceLink)}"
                           target="_blank"
                           rel="noopener noreferrer">

                            View Source

                        </a>

                    ` : escapeHTML(
                        section.source || "Unavailable"
                    )}

                </div>

            </div>`;

        }).join("")}

        <details style="
            padding:14px;
            border:1px solid var(--border,rgba(128,128,128,.2));
            border-radius:10px;
            margin-top:15px">

            <summary style="cursor:pointer;font-size:13px">
                Missing Financial Metrics
                (${(data.missing_financial_metrics || []).length})
            </summary>

            ${(data.missing_financial_metrics || []).map(metric => `

                <p style="font-size:12px;opacity:.7">

                    ${escapeHTML(metric.replace(/_/g, " "))}

                </p>

            `).join("")}

        </details>

        <details style="
            padding:14px;
            border:1px solid var(--border,rgba(128,128,128,.2));
            border-radius:10px;
            margin-top:10px">

            <summary style="cursor:pointer;font-size:13px">
                Research Methodology & Limitations
            </summary>

            <p style="font-size:12px">

                ${escapeHTML(data.analysis_method || "")}

            </p>

            ${(data.limitations || []).map(item => `

                <p style="font-size:12px;opacity:.7">

                    &bull; ${escapeHTML(item)}

                </p>

            `).join("")}

        </details>`;

    } catch (error) {

        output.textContent =
            "Research temporarily unavailable. Please retry.";

    } finally {

        button.disabled = false;
        button.textContent = "Refresh Research Report";

    }
}

function renderNewsIntelligence(data) {

    return `
    <div class="block"
         data-news-company="${escapeHTML(String(data?.company || ""))}">

        <p class="block-title">
            News & Sentiment Intelligence
        </p>

        <p style="font-size:12px;opacity:.7">
            Recent company news and business developments.
        </p>

        <button type="button"
            onclick="loadCompanyNews(this)"
            style="padding:10px 16px;border-radius:8px;cursor:pointer">
            Load Company News
        </button>

        <div class="company-news-results"
             style="margin-top:15px">
        </div>

    </div>`;
}


async function loadCompanyNews(button) {

    const panel = button.closest("[data-news-company]");

    const output = panel.querySelector(
        ".company-news-results"
    );

    button.disabled = true;
    button.textContent = "Loading news...";

    output.textContent = "Retrieving company news.";

    try {

        const response = await fetch(
            "/api/ipo/" +
            encodeURIComponent(panel.dataset.newsCompany) +
            "/news",
            {signal: AbortSignal.timeout(30000)}
        );

        if (!response.ok) {
            throw new Error("News request failed");
        }

        const data = await response.json();

        if (!data.available) {

            output.textContent =
                data.reason || "No relevant news available.";

            return;
        }

        panel.newsData = data;

        displayCompanyNews(panel, "all");

    } catch (error) {

        output.textContent =
            "News temporarily unavailable. Please retry.";

    } finally {

        button.disabled = false;
        button.textContent = "Refresh Company News";

    }
}


function displayCompanyNews(panel, category) {
    // V7 NEWS LIMIT
    const expanded = panel.iv7NewsExpanded === true;

    const data = panel.newsData;

    if (!data) return;

    const output = panel.querySelector(
        ".company-news-results"
    );

    const articles = data.articles || [];

    const distribution = data.event_distribution || {};

    const filtered = articles.filter(article =>
        category === "all" ||
        (article.events || []).includes(category)
    );

    const filters = [
        ["all", "All News", articles.length],
        ...Object.entries(NEWS_EVENT_LABELS)
            .filter(([key]) => distribution[key] > 0)
            .map(([key,label]) =>
                [key,label,distribution[key]]
            )
    ];

    output.innerHTML = `

    <div style="
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(120px,1fr));
        gap:10px;
        margin-bottom:15px">

        ${[
            ["Total Articles", articles.length],
            ["Subscription", distribution.subscription || 0],
            ["Business Expansion", distribution.business_expansion || 0],
            ["Valuation", distribution.valuation || 0]
        ].map(([label,value]) => `

            <div style="
                padding:14px;
                border:1px solid var(--border,rgba(128,128,128,.2));
                border-radius:10px">

                <div style="font-size:11px;opacity:.7">
                    ${label}
                </div>

                <div style="font-size:24px;font-weight:700">
                    ${escapeHTML(String(value))}
                </div>

            </div>

        `).join("")}

    </div>

    <div style="
        display:flex;
        flex-wrap:wrap;
        gap:7px;
        margin-bottom:15px">

        ${filters.map(([key,label,count]) => `

            <button type="button"
                data-news-filter="${key}"
                aria-pressed="${key === category}"
                style="
                    padding:7px 12px;
                    border-radius:20px;
                    cursor:pointer;
                    font-size:11px;
                    font-weight:${key === category ? 700 : 400};
                    opacity:${key === category ? 1 : .75}">

                ${label} (${count})

            </button>

        `).join("")}

    </div>

    <div style="max-height:650px;overflow-y:auto">

        ${(expanded ? filtered : filtered.slice(0, 3)).map(article => {

            let link = "";

            try {

                const url = new URL(article.url);

                if (url.protocol === "https:") {
                    link = url.href;
                }

            } catch {}

            const date = article.published_at
                ? new Date(article.published_at)
                : null;

            const published =
                date && !isNaN(date.getTime())
                ? date.toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Kolkata"
                }) + " IST"
                : "Date unavailable";

            const title = escapeHTML(article.title || "");

            return `

            <div style="
                padding:15px;
                margin-bottom:10px;
                border:1px solid var(--border,rgba(128,128,128,.2));
                border-radius:10px">

                <div style="font-size:11px;opacity:.7">

                    ${escapeHTML(article.source || "Unknown")}
                    &middot;
                    ${escapeHTML(published)}

                </div>

                <div style="
                    font-size:14px;
                    font-weight:600;
                    line-height:1.6;
                    margin:8px 0">

                    ${link ? `
                        <a href="${escapeHTML(link)}"
                           target="_blank"
                           rel="noopener noreferrer"
                           style="color:inherit">
                            ${title}
                        </a>
                    ` : title}

                </div>

                <div style="
                    display:flex;
                    flex-wrap:wrap;
                    gap:6px">

                    ${(article.events || []).map(event => `

                        <span style="
                            font-size:10px;
                            padding:4px 8px;
                            border-radius:5px;
                            background:rgba(128,128,128,.12)">

                            ${escapeHTML(
                                NEWS_EVENT_LABELS[event] || event
                            )}

                        </span>

                    `).join("")}

                </div>

            </div>`;

        }).join("") || "<p>No articles in this category.</p>"}

    </div>

    <p style="font-size:11px;opacity:.7;margin-top:12px">
        Source: ${escapeHTML(data.source || "Unknown")}
        &middot; Showing ${expanded ? filtered.length : Math.min(3, filtered.length)} of ${filtered.length} articles.
        Headlines and event labels are not independently verified.
        Refresh may return cached news.
    </p>`;

    
    if (filtered.length > 3) {

        const toggle = document.createElement("button");

        toggle.type = "button";
        toggle.className = "iv7-news-toggle";

        toggle.textContent = expanded
            ? "Show Less"
            : "Show All " + filtered.length + " Articles";

        toggle.addEventListener("click", () => {

            panel.iv7NewsExpanded = !expanded;

            displayCompanyNews(panel, category);
        });

        output.appendChild(toggle);
    }

    output.querySelectorAll("[data-news-filter]")
        .forEach(button => {

            button.addEventListener("click", () => {

                displayCompanyNews(
                    panel,
                    button.dataset.newsFilter
                );

            });

        });
}

function renderDocumentResearch(data) {

    const company = String(data?.company || "");

    return `
    <div class="block" data-research-company="${escapeHTML(company)}">

        <p class="block-title">
            Offer Document Intelligence
        </p>

        <p style="font-size:12px;opacity:.75">
            Company disclosures with PDF page-level evidence.
        </p>

        <button type="button"
            onclick="loadDocumentResearch(this)"
            style="padding:10px 16px;border-radius:8px;cursor:pointer">
            Load Document Research
        </button>

        <div class="document-research-results"
             style="margin-top:15px">
        </div>

    </div>`;
}


async function loadDocumentResearch(button) {

    const panel = button.closest("[data-research-company]");
    const output = panel.querySelector(
        ".document-research-results"
    );

    const company = panel.dataset.researchCompany;

    button.disabled = true;
    button.textContent = "Analyzing document...";

    output.textContent =
        "Checking offer documents and cached research.";

    try {

        const response = await fetch(
            "/api/ipo/" +
            encodeURIComponent(company) +
            "/research",
            {signal: AbortSignal.timeout(180000)}
        );

        if (!response.ok) {
            throw new Error("Research request failed");
        }

        const data = await response.json();

        if (!data.available) {

            output.textContent =
                data.reason || "Document unavailable.";

            return;
        }

        const r = data.research;

        const labels = {
            business_model: "Business Model",
            risk_factors: "Disclosed Risk Factors",
            customer_concentration: "Customer Concentration",
            supplier_concentration: "Supplier Concentration",
            legal_litigation: "Legal & Litigation",
            ipo_objectives: "IPO Objectives",
            competitive_strengths: "Competitive Strengths",
            financial_risks: "Financial Risks",
            management: "Management & Promoters",
            industry: "Industry Overview"
        };

        let sourceLink = "";

        try {
            const url = new URL(data.document_url);

            const official = [
                "sebi.gov.in",
                "nseindia.com",
                "bseindia.com"
            ].some(domain =>
                url.hostname === domain ||
                url.hostname.endsWith("." + domain)
            );

            if (url.protocol === "https:" && official) {

                sourceLink = `
                <a href="${escapeHTML(url.href)}"
                   target="_blank"
                   rel="noopener noreferrer">
                    View source document
                </a>`;
            }
        } catch {}

        output.innerHTML = `

        <div style="
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(120px,1fr));
            gap:12px;
            margin-bottom:16px">

            ${[
                ["Document", data.document_type],
                ["PDF Pages", r.total_pages],
                ["Topics Detected", r.topics_detected + "/" + r.total_topics],
                ["Topic Coverage", r.coverage_pct + "%"]
            ].map(([label,value]) => `
                <div style="
                    padding:14px;
                    border:1px solid var(--border,rgba(128,128,128,.2));
                    border-radius:10px">

                    <div style="font-size:11px;opacity:.7">
                        ${label}
                    </div>

                    <div style="font-size:20px;font-weight:700">
                        ${escapeHTML(String(value))}
                    </div>
                </div>
            `).join("")}

        </div>

        ${renderBusinessRiskIntelligence(data.risk_intelligence)}

        ${Object.entries(labels).map(([key,label]) => {

            const evidence = r.evidence?.[key] || [];

            return `
            <details style="
                border:1px solid var(--border,rgba(128,128,128,.2));
                border-radius:8px;
                padding:12px;
                margin-bottom:8px">

                <summary style="cursor:pointer;font-weight:600">
                    ${label} (${evidence.length} matches)
                </summary>

                ${evidence.map(item => `
                    <div style="
                        margin-top:12px;
                        padding:12px;
                        background:rgba(128,128,128,.05);
                        border-radius:6px">

                        <div style="font-size:11px;font-weight:700">
                            PDF Page ${escapeHTML(String(item.pdf_page))}
                        </div>

                        <p style="font-size:12px;line-height:1.7">
                            ${escapeHTML(item.excerpt || "")}
                        </p>
                    </div>
                `).join("") || "<p>No matching evidence found.</p>"}

            </details>`;

        }).join("")}

        <div style="font-size:12px;line-height:1.7;margin-top:15px">
            ${sourceLink}

            <p>
                Keyword-based evidence, not verified risk findings.
                Draft prospectus disclosures may change.
                Company identity has not been fully verified.
            </p>
        </div>`;
        
    } catch (error) {

        output.textContent =
            "Research temporarily unavailable. Please retry.";

    } finally {

        button.disabled = false;
        button.textContent = "Reload Document Research";

    }
}

function renderCompanyIntelligence(fin) {

    const p = fin?.company_intelligence;

    if (!p || !p.available) return "";

    const labels = {
        business_analysis: "Business & Company Analysis",
        promoters: "Promoters & Shareholding",
        ipo_objectives: "Objects of the Issue",
        peer_comparison: "Peer Comparison",
        anchor_investors: "Anchor Investors",
        margin_profile: "Margin & Return Profile"
    };

    return `
    <div class="block">

        <p class="block-title">Company Intelligence</p>

        <div class="section-subtitle">
            Source-based company research |
            ${p.available_sections}/${p.total_sections} sections available
        </div>

        <div style="
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(260px,1fr));
            gap:12px;
            margin-top:16px;
        ">

            ${Object.entries(labels).map(([key,label]) => `
                <div style="
                    border:1px solid var(--border,rgba(128,128,128,.2));
                    border-radius:10px;
                    padding:15px;
                ">

                    <div style="font-size:14px;font-weight:700;margin-bottom:10px;">
                        ${label}
                    </div>

                    <div style="
                        font-size:12px;
                        line-height:1.8;
                        max-height:200px;
                        overflow:auto;
                    ">
                        ${escapeHTML(
                            p.sections?.[key] ||
                            "Information unavailable from source."
                        )}
                    </div>

                </div>
            `).join("")}

        </div>

        <div style="margin-top:15px;font-size:12px;color:var(--muted);">
            Source: ${escapeHTML(p.source)}
            | Extracted source content, not independently verified.
            | Long sections may be truncated.
        </div>

    </div>`;
}



function renderProfessionalValuation(fin) {

    if (!fin || !fin.available) return "";

    const safe = value => String(value ?? "")
        .replace(/[&<>"']/g, c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[c]);

    const valid = value =>
        value !== null &&
        value !== undefined &&
        value !== "" &&
        Number.isFinite(Number(value));

    const fmt = (value, suffix = "") =>
        valid(value)
        ? Number(value).toFixed(2) + suffix
        : "Unavailable";

    const health = fin.financial_health || {};
    const metrics = health.metrics || {};
    const valuation = fin.valuation || {};
    const peer = fin.peer_valuation || {};

    const peers = (peer.peers || [])
        .filter(item => valid(item.pe) && Number(item.pe) > 0)
        .sort((a, b) => b.pe - a.pe);

    const companyPE = valuation.pe_post_issue;

    // V54 CONSOLIDATED FINANCIAL RESEARCH

    const benchmark = peer.benchmarks || {};

    const numeric = value =>
        (typeof value === "number" ||
        (typeof value === "string" && value.trim() !== "")) &&
        Number.isFinite(Number(value));

    const metricFormat = (value, suffix = "") =>
        numeric(value)
            ? Number(value).toFixed(2) + suffix
            : "N/A";

    const comparisonMetrics = [
        ["P/E (Post)", "pe", valuation.pe_post_issue, "x"],
        ["P/B", "pb", valuation.pbv, "x"],
        ["EV/EBITDA", "ev_ebitda", metrics.ev_ebitda, "x"],
        ["ROE", "roe", metrics.calculated_roe, "%"],
        ["ROCE", "roce", metrics.reported_roce, "%"],
        ["ROIC", "roic", metrics.roic, "%"],
        ["EBITDA Margin", "ebitda_margin", metrics.ebitda_margin, "%"],
        ["Debt/Equity", "debt_equity", metrics.calculated_debt_equity, "x"]
    ];

    const comparisonRows = comparisonMetrics.map(
        ([label, key, companyValue, suffix]) => {

            const item = benchmark[key] || {};

            const median = key === "pe"
                ? item.median ?? peer.median_pe
                : item.median;

            const count = item.peer_count ??
                (key === "pe" ? peers.length : 0);

            let difference = "N/A";

            if (numeric(companyValue) &&
                numeric(median) && count >= 2) {

                const a = Number(companyValue);
                const b = Number(median);

                let delta;
                let unit;

                if (suffix === "%") {
                    delta = a - b;
                    unit = " pp";
                } else if (key === "debt_equity") {
                    delta = a - b;
                    unit = "x";
                } else if (b > 0 && a > 0) {
                    delta = (a - b) / b * 100;
                    unit = "%";
                }

                if (Number.isFinite(delta)) {
                    difference =
                        (delta > 0 ? "+" : "") +
                        delta.toFixed(2) + unit;
                }
            }

            return `
                <tr>
                    <td>${safe(label)}</td>
                    <td>${metricFormat(companyValue, suffix)}</td>
                    <td>${metricFormat(median, suffix)}</td>
                    <td>${safe(difference)}</td>
                    <td>${safe(count)}</td>
                </tr>`;
        }
    ).join("");

    const peerComparisonTable = `
        <div class="financial-table-wrap">
            <table class="financial-table iv54-comparison">
                <thead>
                    <tr>
                        <th>Metric</th>
                        <th>IPO</th>
                        <th>Peer Median</th>
                        <th>Difference</th>
                        <th>Peers</th>
                    </tr>
                </thead>
                <tbody>${comparisonRows}</tbody>
            </table>
        </div>

        <p class="hist-muted" style="margin:10px 0">
            Descriptive comparison only. Financial periods,
            valuation bases and peer comparability are unverified.
            N/A indicates unavailable information.
        </p>
    `;

    const riskMetrics = [
        ["Annual Debt Growth", metrics.debt_growth, "%"],
        ["Debt / Equity", metrics.calculated_debt_equity, "x"],
        ["Interest Coverage", metrics.interest_coverage, "x"],
        ["Operating Cash Flow", metrics.operating_cash_flow, ""],
        ["Free Cash Flow", metrics.free_cash_flow, ""]
    ];

    const riskObservations = [];

    if (numeric(metrics.pat_growth) &&
        Number(metrics.pat_growth) < 0) {
        riskObservations.push("Annual profit declined.");
    }

    if (numeric(metrics.debt_growth) &&
        Number(metrics.debt_growth) > 0) {
        riskObservations.push("Annual borrowings increased.");
    }

    if (numeric(metrics.interest_coverage) &&
        Number(metrics.interest_coverage) < 1) {
        riskObservations.push(
            "Reported interest coverage is below 1x."
        );
    }

    if (numeric(metrics.operating_cash_flow) &&
        Number(metrics.operating_cash_flow) < 0) {
        riskObservations.push("Operating cash flow is negative.");
    }

    if (numeric(metrics.free_cash_flow) &&
        Number(metrics.free_cash_flow) < 0) {
        riskObservations.push(
            "Free cash flow is negative. Capital expenditure context is required."
        );
    }

    const riskSection = `
        <div class="hist-section">
            <h3>Financial Risk & Cash Flow</h3>

            <div class="hist-grid">
                ${riskMetrics.map(([label,value,suffix]) => `
                    <div class="hist-card">
                        <div class="hist-muted">${safe(label)}</div>
                        <div class="${numeric(value)
                            ? "hist-value" : "iv-unavailable"}">
                            ${metricFormat(value,suffix)}
                        </div>
                    </div>
                `).join("")}
            </div>

            ${riskObservations.map(text => `
                <p class="hist-muted" style="margin-top:8px">
                    ${safe(text)}
                </p>
            `).join("")}

            <p class="hist-muted" style="margin-top:10px">
                Cash flow figures retain source-reported units.
                Missing inputs are not estimated.
            </p>
        </div>
    `;


    const maximum = Math.max(
        1,
        ...peers.map(item => Number(item.pe)),
        valid(companyPE) ? Number(companyPE) : 0
    );

    const chartRows = [...peers];

    if (valid(companyPE) && Number(companyPE) > 0) {

        chartRows.unshift({
            company: "IPO Post-Issue P/E",
            pe: companyPE,
            current: true
        });
    }

    const cards = [
        ["Post-Issue P/E", companyPE, "x"],
        ["Price / Book", valuation.pbv, "x"],
        ["Historical PEG", metrics.historical_peg, "x"],
        ["EV / EBITDA", metrics.ev_ebitda, "x"],
        ["Calculated ROE", metrics.calculated_roe, "%"],
        ["Calculated ROIC", metrics.roic, "%"],
        ["Reported ROCE", metrics.reported_roce, "%"],
        ["EBITDA Margin", metrics.ebitda_margin, "%"],
        ["PAT Growth", metrics.pat_growth, "%"]
    ];

    const coverage = valid(health.completeness_pct)
        ? Math.max(0, Math.min(100,
            Number(health.completeness_pct)))
        : 0;

    return `
        <section class="hist-panel iv-valuation-panel">

            <div class="hist-header">
                <div>
                    <h2>Valuation Intelligence</h2>
                    <p class="hist-muted">
                        Reported valuation and calculated
                        financial metrics
                    </p>
                </div>

                <span class="iv-period">
                    ${safe(health.latest_period || "Period unavailable")}
                </span>
            </div>

            <div class="hist-grid">

                ${cards.map(([label, value, suffix]) => `
                    <div class="hist-card">

                        <div class="hist-muted">
                            ${safe(label)}
                        </div>

                        <div class="${valid(value)
                            ? "hist-value"
                            : "iv-unavailable"}">

                            ${fmt(value, suffix)}

                        </div>

                    </div>
                `).join("")}

            </div>

            <div class="hist-section">

                <h3>Peer Valuation Comparison</h3>
${peerComparisonTable}

                <p class="hist-muted">
                    ${peers.length} peer companies |
                    Median P/E: ${fmt(peer.median_pe, "x")}
                </p>

                ${peers.length ? chartRows.map(item => `

                    <div class="iv-peer-row">

                        <div class="iv-peer-label">
                            <span>${safe(item.company)}</span>
                            <strong>${fmt(item.pe, "x")}</strong>
                        </div>

                        <div class="iv-peer-track">

                            <div class="iv-peer-bar
                                ${item.current ? "iv-peer-current" : ""}"
                                style="width:${
                                    Number(item.pe) / maximum * 100
                                }%">
                            </div>

                        </div>

                    </div>

                `).join("") : `
                    <p class="hist-muted">
                        Structured peer valuation data unavailable.
                    </p>
                `}

            </div>

            ${riskSection}

            <div class="hist-section">

                <h3>Financial Data Coverage</h3>

                <div class="iv-peer-label">

                    <span>
                        ${safe(health.available_metrics ?? 0)}
                        of
                        ${safe(health.total_metrics ?? 0)}
                        metrics available
                    </span>

                    <strong>${coverage.toFixed(2)}%</strong>

                </div>

                <div class="iv-peer-track">

                    <div class="iv-peer-bar"
                         style="width:${coverage}%">
                    </div>

                </div>

                <details class="iv-missing-details">

                    <summary>Unavailable Financial Metrics</summary>

                    <div class="iv-missing-grid">

                        ${Object.entries(metrics)
                            .filter(([key, value]) => !valid(value))
                            .map(([key]) => `
                                <span>
                                    ${safe(key.replace(/_/g, " "))}
                                </span>
                            `).join("") || "No missing metrics"}

                    </div>

                </details>

            </div>

            <div class="hist-warning">
                Source-reported values are not independently verified.
                Missing financial inputs are not estimated.
                Data coverage measures availability, not accuracy.
                Peer P/E differences do not establish fair value.
            </div>

        </section>
    `;
}


function renderAnnualFinancialPerformance(fin) {

    const health = fin?.financial_health;

    if (!health) return "";

    const metrics = health.metrics || {};

    const rows = (fin.financials || [])
        .filter(row => row.period_type === "annual"
            || /^FY\s*20\d{2}$/i.test(row.period || ""));

    const definitions = [
        ["Total Income Growth", "total_income_growth", "%"],
        ["Total Income CAGR", "total_income_cagr", "%"],
        ["PAT Growth", "pat_growth", "%"],
        ["PAT CAGR", "pat_cagr", "%"],
        ["EBITDA / Total Income", "ebitda_to_total_income", "%"],
        ["PAT / Total Income", "pat_to_total_income", "%"],
        ["Calculated ROE", "calculated_roe", "%"],
        ["Reported ROCE", "reported_roce", "%"],
        ["Debt-to-Equity", "calculated_debt_equity", "x"],
        ["Borrowings Growth", "debt_growth", "%"],
        ["Peer P/E Premium", "peer_pe_premium_pct", "%"],
        ["Historical PEG", "historical_peg", "x"],
        ["ROIC", "roic", "%"],
        ["Interest Coverage", "interest_coverage", "x"],
        ["Free Cash Flow", "free_cash_flow", ""],
        ["EV / EBITDA", "ev_ebitda", "x"]
    ];

    function format(value, suffix = "") {

        if (value === null || value === undefined
            || value === "" || !Number.isFinite(Number(value))) {
            return "Unavailable";
        }

        return Number(value).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        }) + suffix;
    }

    return `

    <div class="block">

        <p class="block-title">
            Annual Financial Performance
        </p>

        <p style="font-size:12px;opacity:.7">
            Latest annual period:
            ${escapeHTML(health.latest_period || "Unavailable")}
            &middot;
            ${health.annual_period_count || 0} annual periods
        </p>

        <div style="
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(155px,1fr));
            gap:10px;
            margin:15px 0">

            ${definitions.map(([label,key,suffix]) => `

                <div style="
                    border:1px solid var(--border,rgba(128,128,128,.2));
                    padding:14px;
                    border-radius:10px">

                    <div style="font-size:11px;opacity:.7">
                        ${label}
                    </div>

                    <div style="
                        font-size:${metrics[key] == null ? 13 : 23}px;
                        font-weight:600;
                        margin-top:7px;
                        opacity:${metrics[key] == null ? .5 : 1}">

                        ${escapeHTML(format(metrics[key],suffix))}

                    </div>

                </div>

            `).join("")}

        </div>

        <div style="overflow-x:auto">

            <table style="
                width:100%;
                border-collapse:collapse;
                font-size:12px">

                <thead>

                    <tr>
                        <th style="padding:10px;text-align:left">Period</th>
                        <th>Total Income</th>
                        <th>Revenue</th>
                        <th>PAT</th>
                        <th>EBITDA</th>
                        <th>Net Worth</th>
                        <th>Borrowings</th>
                    </tr>

                </thead>

                <tbody>

                    ${rows.map(row => `

                        <tr style="
                            border-top:1px solid rgba(128,128,128,.15)">

                            <td style="padding:12px">
                                ${escapeHTML(row.period || "")}
                            </td>

                            ${[
                                "total_income",
                                "revenue",
                                "pat",
                                "ebitda",
                                "net_worth",
                                "borrowings"
                            ].map(key => `

                                <td style="
                                    padding:10px;
                                    text-align:center">

                                    ${escapeHTML(format(row[key]))}

                                </td>

                            `).join("")}

                        </tr>

                    `).join("")}

                </tbody>

            </table>

        </div>

        <p style="font-size:11px;opacity:.7;margin-top:12px">
            Financial figures use the source table's reported units.
            Total income and operating revenue are separate.
            Interim periods are excluded from annual calculations.
        </p>

        <div style="margin-top:15px">

            <div style="font-size:12px">
                Financial Metric Completeness:
                ${escapeHTML(format(health.completeness_pct,"%"))}
            </div>

            <div style="
                height:7px;
                border-radius:5px;
                background:rgba(128,128,128,.15);
                margin-top:8px;
                overflow:hidden">

                <div style="
                    height:100%;
                    width:${Math.max(0,Math.min(100,
                        Number(health.completeness_pct) || 0))}%;
                    background:#64748b">
                </div>

            </div>

            <p style="font-size:11px;opacity:.7">
                ${health.available_metrics || 0} of
                ${health.total_metrics || 0} supported metrics available.
                Completeness does not measure accuracy.
            </p>

        </div>

    </div>`;

}

function renderAdvancedFinancialHealth(fin) {

    const h = fin?.financial_health;

    if (!h || !h.metrics) return "";

    const m = h.metrics;

    const metrics = [
        ["Revenue Growth", "revenue_growth", "%"],
        ["PAT Growth", "pat_growth", "%"],
        ["Revenue CAGR", "revenue_cagr", "%"],
        ["PAT CAGR", "pat_cagr", "%"],
        ["EPS Growth", "eps_growth", "%"],
        ["EBITDA Margin", "ebitda_margin", "%"],
        ["PAT Margin", "pat_margin", "%"],
        ["Calculated ROE", "calculated_roe", "%"],
        ["Reported ROCE", "reported_roce", "%"],
        ["Debt / Equity", "calculated_debt_equity", "x"],
        ["Debt Growth", "debt_growth", "%"],
        ["Historical PEG", "historical_peg", ""],
        ["Peer P/E Premium", "peer_pe_premium_pct", "%"],
        ["ROIC", "roic", "%"],
        ["EV / EBITDA", "ev_ebitda", "x"],
        ["Interest Coverage", "interest_coverage", "x"],
        ["Free Cash Flow", "free_cash_flow", ""]
    ];

    const format = (value, suffix) =>
        value == null || !Number.isFinite(Number(value))
            ? "\u2014"
            : Number(value).toFixed(2) + suffix;

    return `
    <div class="block">

        <p class="block-title">
            Advanced Financial Health &amp; Valuation
        </p>

        <div class="section-subtitle">
            ${escapeHTML(h.latest_period || "Period unavailable")}
            | ${h.annual_period_count} annual periods
            | ${h.available_metrics}/${h.total_metrics} metrics available
        </div>

        <div class="financial-kpis" style="
            margin-top:15px;
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(145px,1fr));
            gap:10px;
        ">
            ${metrics.map(([label,key,suffix]) => `
                <div class="financial-kpi">
                    <span>${label}</span>
                    <strong>${format(m[key],suffix)}</strong>
                </div>
            `).join("")}
        </div>

        <div style="margin-top:16px;font-size:12px;">
            <strong>Financial Observations</strong>
            ${(h.observations || []).map(x =>
                `<div style="margin-top:6px;">${escapeHTML(x)}</div>`
            ).join("") || "<div>No flagged observations from available metrics.</div>"}
        </div>

        <div style="margin-top:14px;font-size:12px;color:var(--muted);line-height:1.6;">
            CAGR period: ${h.cagr_years} years.
            Historical PEG uses past annual EPS growth, not forecast growth.
            Missing figures remain unavailable.
            Source figures and peer comparability require verification.
        </div>

    </div>`;
}

function renderFinancialIntelligence(fin){
  if(!fin || !fin.available) return `<div class="financial-intelligence"><div class="financial-head"><div><div class="financial-title">Financial + Valuation Intelligence</div><div class="financial-subtitle">Offer-document financials and valuation metrics</div></div><div class="financial-badge">Unavailable</div></div><div class="financial-unavailable">${escapeHTML(fin?.reason || 'No verified financial data was returned for this IPO.')} Missing figures are shown as unavailable rather than estimated.</div></div>`;
  const v=fin.valuation||{}, a=fin.analysis||{}, rows=Array.isArray(fin.financials)?fin.financials:[];
  const n=x=>nullableNumber(x); const f=(x,s='')=>n(x)===null?'—':`${new Intl.NumberFormat('en-IN',{maximumFractionDigits:20,useGrouping:true}).format(n(x))}${s}`;
  const table=rows.length?`<div class="financial-table-wrap"><table class="financial-table"><thead><tr><th>Period</th><th>Revenue</th><th>PAT</th><th>EBITDA</th><th>Net Worth</th><th>Debt</th><th>EPS (Pre)</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${escapeHTML(r.period||'—')}</td><td>${f(r.revenue)}</td><td>${f(r.pat)}</td><td>${f(r.ebitda)}</td><td>${f(r.net_worth)}</td><td>${f(r.borrowings)}</td><td>${f(r.eps)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="financial-unavailable">No financial statement table was returned.</div>';
  const cases=(items,risk)=>items?.length?items.map(x=>`<div class="financial-case-item"><span class="financial-dot ${risk?'risk':''}"></span><span>${escapeHTML(x)}</span></div>`).join(''):'<div class="financial-unavailable">No major signal identified.</div>';
  return `<div class="financial-intelligence"><div class="financial-head"><div><div class="financial-title">Financial + Valuation Intelligence</div><div class="financial-subtitle">Restated offer-document figures · ${escapeHTML(fin.as_of||'latest available period')}</div></div><div class="financial-badge ${a.score!==null&&a.score>=60?'positive':''}">${escapeHTML(a.label||'Financial read')}${a.score===null?'':` · ${a.score}/100`}</div></div><div class="financial-grid"><div class="block" style="padding:0;border:0"><div class="analysis-v2-title" style="margin-bottom:10px">Financial trend</div>${table}<div class="financial-kpis" style="margin-top:10px"><div class="financial-kpi"><span>Revenue Growth</span><strong>${f(a.revenue_growth,'%')}</strong></div><div class="financial-kpi"><span>PAT Growth</span><strong>${f(a.pat_growth,'%')}</strong></div><div class="financial-kpi"><span>ROE</span><strong>${f(v.ro_e,'%')}</strong></div><div class="financial-kpi"><span>ROCE</span><strong>${f(v.ro_ce,'%')}</strong></div><div class="financial-kpi"><span>Debt / Equity</span><strong>${f(v.debt_equity)}</strong></div><div class="financial-kpi"><span>EPS (Pre)</span><strong>${f(v.eps_pre_issue,' ₹')}</strong></div><div class="financial-kpi"><span>EPS (Post)</span><strong>${f(v.eps_post_issue,' ₹')}</strong></div></div></div><div class="block" style="padding:0;border:0"><div class="analysis-v2-title" style="margin-bottom:10px">Valuation</div><div class="financial-kpis"><div class="financial-kpi"><span>P/E Pre</span><strong>${f(v.pe_pre_issue,'x')}</strong></div><div class="financial-kpi"><span>P/E Post</span><strong>${f(v.pe_post_issue,'x')}</strong></div><div class="financial-kpi"><span>P/BV</span><strong>${f(v.pbv,'x')}</strong></div><div class="financial-kpi"><span>NAV / Share</span><strong>${f(v.nav_per_share,' ₹')}</strong></div><div class="financial-kpi"><span>EBITDA Margin</span><strong>${f(v.ebitda_margin,'%')}</strong></div><div class="financial-kpi"><span>PAT Margin</span><strong>${f(v.pat_margin,'%')}</strong></div></div><div class="financial-kpis" style="margin-top:8px"><div class="financial-kpi"><span>Market Cap</span><strong>${f(v.market_cap,' Cr')}</strong></div><div class="financial-kpi"><span>Peer Median P/E</span><strong>${f(v.peer_median_pe,'x')}</strong></div><div class="financial-kpi"><span>RO-NW</span><strong>${f(v.ro_nw,'%')}</strong></div></div></div></div><div class="financial-cases"><div class="financial-case"><div class="financial-case-title">Fundamental positives</div>${cases(a.positives,false)}</div><div class="financial-case"><div class="financial-case-title">Financial / valuation risks</div>${cases(a.risks,true)}</div></div><div class="financial-source">Source: ${escapeHTML(fin.source||'Offer-document data')}${/^https?:\/\//i.test(String(fin.source_url || ""))?` · <a href="${escapeHTML(fin.source_url)}" target="_blank" rel="noopener noreferrer">view source</a>`:''} · Mechanical screen, not investment advice.</div></div>`;
}


function renderDataIntelligence(data) {
    const quality = data.data_quality;

    if (!quality || !quality.fields) {
        return `
        <div class="block">
            <p class="block-title">Data Intelligence</p>
            <div class="section-subtitle">
                Source metadata unavailable for this snapshot.
            </div>
        </div>`;
    }

    const labels = {
        gmp_value: "Grey Market Premium",
        price: "Issue Price",
        sub_overall: "Overall Subscription",
        sub_qib: "QIB Subscription",
        sub_nii: "NII Subscription",
        ...(quality.fields.sub_ind
            ? {sub_ind:"Individual Investors (IND)"}
            : {}),
        ...(!quality.fields.sub_ind || data.sub_retail!=null
            ? {sub_retail:"Retail Subscription"}
            : {})
    };

    const colors = {
        retrieved: "#22c55e",
        historical: "#f59e0b",
        unavailable: "#94a3b8"
    };

    const completeness = Number(quality.completeness_pct);
    const coverage = Number.isFinite(completeness)
        ? Math.max(0, Math.min(100, completeness))
        : 0;

    const agreement =
        quality.source_agreement?.status || "unverified";

    const agreementColor =
        agreement === "consistent" ? "#22c55e" :
        agreement === "conflicting" ? "#ef4444" :
        "#f59e0b";

    const warnings = Array.isArray(quality.warnings)
        ? quality.warnings : [];

    const rows = Object.entries(labels).map(([key, label]) => {
        const field = quality.fields[key] || {};
        const status = field.status || "unknown";
        const source = field.source || "Unknown";
        const timestamp = field.retrieved_at
            ? new Date(field.retrieved_at) : null;

        const validTime = timestamp &&
            Number.isFinite(timestamp.getTime());

        const time = validTime
            ? timestamp.toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata"
              }) + " IST"
            : "Unknown";

        return `
            <tr>
                <td>${escapeHTML(label)}</td>
                <td>${escapeHTML(source)}</td>
                <td style="color:${colors[status] || "#94a3b8"}">
                    ${escapeHTML(status.toUpperCase())}
                </td>
                <td>${escapeHTML(time)}</td>
            </tr>`;
    }).join("");

    return `
    <div class="block" id="dataIntelligencePanel">

        <p class="block-title">Data Intelligence</p>

        <div class="section-subtitle">
            Source provenance, data coverage and validation
        </div>

        <div class="financial-kpis" style="margin:16px 0">

            <div class="financial-kpi">
                <span>Data Completeness</span>
                <strong>${coverage}%</strong>
            </div>

            <div class="financial-kpi">
                <span>Retrieved Fields</span>
                <strong>
                    ${escapeHTML(String(quality.retrieved_fields ?? "Unknown"))}
                    /
                    ${escapeHTML(String(quality.total_fields ?? "Unknown"))}
                </strong>
            </div>

            <div class="financial-kpi">
                <span>Historical Fields</span>
                <strong>
                    ${escapeHTML(String(quality.historical_fields ?? "Unknown"))}
                </strong>
            </div>

            <div class="financial-kpi">
                <span>Missing Fields</span>
                <strong>
                    ${escapeHTML(String(quality.missing_fields ?? "Unknown"))}
                </strong>
            </div>

            <div class="financial-kpi">
                <span>Source Agreement</span>
                <strong style="color:${agreementColor}">
                    ${escapeHTML(agreement.toUpperCase())}
                </strong>
            </div>

            <div class="financial-kpi">
                <span>Validation Warnings</span>
                <strong style="color:${warnings.length ? "#ef4444" : "#22c55e"}">
                    ${warnings.length}
                </strong>
            </div>

        </div>

        <div style="height:8px;background:#334155;border-radius:8px;overflow:hidden;margin-bottom:20px">
            <div style="height:100%;width:${coverage}%;background:#22c55e"></div>
        </div>

        <div style="overflow-x:auto">
            <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13px" cellpadding="10">
                <thead>
                    <tr>
                        <th>Metric</th>
                        <th>Source</th>
                        <th>Status</th>
                        <th>Retrieved At</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>

        <div class="financial-source" style="margin-top:15px">
            Source difference:
            ${quality.source_agreement?.difference_pct == null
                ? "Not available"
                : escapeHTML(String(quality.source_agreement.difference_pct)) + "%"}
        </div>

        ${warnings.length ? `
            <div style="color:#f59e0b;margin-top:12px">
                ${warnings.map(w =>
                    `<p>${escapeHTML(String(w))}</p>`
                ).join("")}
            </div>
        ` : ""}

        <div class="financial-source" style="margin-top:10px">
            Retrieved data may include cached observations.
            Retrieval time is not the original market update time.
            Completeness measures availability, not accuracy.
            Metadata describes the stored snapshot.
        </div>

    </div>`;
}



function renderMomentumIntelligence(history) {

    const m = history?.analytics?.gmp_momentum
        || history?.gmp_momentum;

    if (!m) {
        return `
        <div class="block">
            <p class="block-title">GMP Momentum Intelligence</p>
            <div class="section-subtitle">
                Momentum data unavailable.
            </div>
        </div>`;
    }

    const count = Number(m.snapshot_count || 0);
    const up = Number(m.upward_moves || 0);
    const down = Number(m.downward_moves || 0);
    const unchanged = Number(m.unchanged_moves || 0);
    const movements = up + down;
    const intervals = up + down + unchanged;

    const pct = value =>
        intervals ? (value / intervals * 100) : 0;

    const currency = value =>
        value == null
            ? "\u2014"
            : "\u20b9" + Number(value).toFixed(2);

    const percentage = value =>
        value == null
            ? "\u2014"
            : Number(value).toFixed(2) + "%";

    const signedCurrency = value =>
        value == null
            ? "\u2014"
            : (value > 0 ? "+" : "") + currency(value);


    const q = m.observation_quality || {};

    const duration = value => {
        if (value == null) return "\u2014";

        const minutes = Math.round(Number(value));

        if (!Number.isFinite(minutes) || minutes < 0)
            return "\u2014";

        const days = Math.floor(minutes / 1440);
        const hours = Math.floor((minutes % 1440) / 60);
        const mins = minutes % 60;

        return [
            days ? days + "d" : "",
            hours ? hours + "h" : "",
            mins || !minutes ? mins + "m" : ""
        ].filter(Boolean).join(" ");
    };

    const evidenceLabels = {
        insufficient: "Insufficient Data",
        no_movement: "No Observed Movement",
        limited: "Limited Evidence",
        multiple_movements: "Multiple Observed Changes"
    };

    const observationTime = value => {
        if (!value) return "\u2014";

        const date = new Date(value);

        if (Number.isNaN(date.getTime()))
            return "\u2014";

        return date.toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        }) + " IST";
    };

    const labels = {
        rising: "Rising",
        falling: "Falling",
        stable: "Stable",
        mixed: "Mixed",
        insufficient_data: "Insufficient Data"
    };

    const colors = {
        rising: "#22c55e",
        falling: "#ef4444",
        stable: "#94a3b8",
        mixed: "#f59e0b",
        insufficient_data: "#94a3b8"
    };

    const color = colors[m.momentum] || "#94a3b8";

    let evidence = "";

    if (count < 2) {
        evidence = "Insufficient historical observations.";
    } else if (movements === 0) {
        evidence = "No GMP changes observed. Repeated snapshots do not establish market activity.";
    } else if (movements < 3) {
        evidence = "Limited observed movements. A sustained trend cannot be established.";
    } else {
        evidence = "Multiple GMP movements observed. This describes historical observations, not future performance.";
    }

    const metric = (label, value, tone = "inherit") => `
        <div style="
            padding:14px;
            border:1px solid var(--border, rgba(128,128,128,.2));
            border-radius:10px;
            min-width:0;
        ">
            <div style="font-size:11px;color:var(--muted);margin-bottom:8px;">
                ${label}
            </div>
            <div style="font-size:22px;font-weight:700;color:${tone};">
                ${value}
            </div>
        </div>`;

    return `
    <div class="block">

        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <p class="block-title">GMP Momentum Intelligence</p>
            <span style="color:${color};font-weight:700;font-size:13px;">
                ${labels[m.momentum] || "Unknown"}
            </span>
        </div>

        <div class="section-subtitle" style="margin-bottom:16px;">
            Historical GMP movement and observation analysis
        </div>

        <div style="
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(145px,1fr));
            gap:10px;
        ">
            ${metric("Net GMP Change", signedCurrency(m.net_change), color)}
            ${metric("Observed Volatility", currency(m.volatility))}
            ${metric("Trend Consistency", percentage(m.trend_consistency))}
            ${metric("Movement Frequency", percentage(m.movement_frequency))}
            ${metric("Decline From Peak", currency(m.peak_drawdown))}
            ${metric("Total Snapshots", count)}
        </div>

        <div style="margin-top:20px;">

            <div style="font-size:12px;font-weight:600;margin-bottom:10px;">
                Observed Movement Distribution
            </div>

            <div style="
                display:flex;
                height:10px;
                overflow:hidden;
                border-radius:20px;
                background:rgba(128,128,128,.15);
            ">
                <div style="width:${pct(up)}%;background:#22c55e;"></div>
                <div style="width:${pct(down)}%;background:#ef4444;"></div>
                <div style="width:${pct(unchanged)}%;background:#94a3b8;"></div>
            </div>

            <div style="
                display:flex;
                justify-content:space-between;
                flex-wrap:wrap;
                gap:10px;
                margin-top:10px;
                font-size:12px;
            ">
                <span style="color:#22c55e;">Upward: ${up}</span>
                <span style="color:#ef4444;">Downward: ${down}</span>
                <span style="color:var(--muted);">Unchanged: ${unchanged}</span>
            </div>

        </div>

        <div style="
            margin-top:16px;
            padding:12px;
            border:1px solid var(--border, rgba(128,128,128,.2));
            border-radius:8px;
            font-size:12px;
            color:var(--muted);
            line-height:1.6;
        ">
            <strong>Observation Quality</strong>
            <div>${evidence}</div>
            <div>
                ${movements} observed changes across ${intervals} intervals.
                Snapshots may include repeated or cached data.
            </div>
        </div>


        <div style="margin-top:20px;">

            <p style="font-size:13px;font-weight:600;margin-bottom:12px;">
                Historical Observation Intelligence
            </p>

            <div style="
                display:grid;
                grid-template-columns:repeat(auto-fit,minmax(145px,1fr));
                gap:10px;
            ">
                ${metric("Observation Period", duration(q.observation_minutes))}
                ${metric("Since Last Change (at latest snapshot)", duration(q.minutes_since_last_movement))}
                ${metric("Distinct GMP Values", q.distinct_gmp_values ?? "\u2014")}
                ${metric("Timestamp Coverage", percentage(q.timestamp_coverage_pct))}
            </div>

            <div style="
                margin-top:14px;
                font-size:12px;
                line-height:1.9;
                color:var(--muted);
            ">
                <div>
                    First Observation:
                    ${observationTime(q.first_observed_at)}
                </div>

                <div>
                    Latest Observation:
                    ${observationTime(q.latest_observed_at)}
                </div>

                <div>
                    Last Observed Change:
                    ${observationTime(q.last_movement_at)}
                </div>

                <div style="margin-top:10px;">
                    <strong>Historical Evidence:</strong>
                    ${evidenceLabels[q.evidence_level] || "Unavailable"}
                </div>

                <div>
                    ${escapeHTML(q.evidence_reason || "Observation metadata unavailable.")}
                </div>

                <div style="margin-top:8px;">
                    Observation timestamps are not confirmed market update times.
                    Evidence classification is rule-based, not predictive confidence.
                </div>
            </div>

        </div>

    </div>`;
}



function renderSubscriptionIntelligence(history,data={}) {

    const s = history?.analytics?.subscription_intelligence
        || history?.subscription_intelligence;

    if (!s || !s.categories) {
        return `
        <div class="block">
            <p class="block-title">Subscription Intelligence</p>
            <div class="section-subtitle">
                Subscription analytics unavailable.
            </div>
        </div>`;
    }

    
    const categories = {...s.categories};

    const points = (
        history.category_subscription_history ||
        history.analytics?.category_subscription_history ||
        []
    )
    .map(r => nullableNumber(r.ind))
    .filter(v => v !== null && v >= 0);

    const ind =
        points.at(-1) ??
        nullableNumber(data.sub_ind);

    const useInd =
        ind != null ||
        !!data.data_quality?.fields?.sub_ind;

    if(useInd){

        const delta =
            points.length > 1
            ? ind - points[0]
            : null;

        categories.ind = {

            current: ind,

            snapshot_count: points.length,

            net_change: delta,

            growth_pct:
                delta != null && points[0] > 0
                ? 100 * delta / points[0]
                : null,

            trend:
                delta == null
                ? "insufficient_data"
                : delta > 0
                ? "rising"
                : delta < 0
                ? "falling"
                : "stable"
        };
    }

    const keys = [
        "qib",
        "nii",
        useInd ? "ind" : "retail"
    ];

    const known = keys.filter(
        k => nullableNumber(
            categories[k]?.current
        ) !== null
    );

    const top = Math.max(
        ...known.map(
            k => Number(categories[k].current)
        )
    );

    const best = known.filter(
        k => Number(categories[k].current) === top
    );

    const overall = categories.overall || {};

    const number = (value, suffix = "") =>
        value == null || !Number.isFinite(Number(value))
            ? "\u2014"
            : Number(value).toFixed(2) + suffix;

    const signed = (value, suffix = "") =>
        value == null
            ? "\u2014"
            : (value > 0 ? "+" : "") + number(value, suffix);

    const labels = {
        overall: "Overall",
        qib: "QIB",
        nii: "NII",
        ...(useInd ? {ind:"IND"} : {retail:"Retail"})
    };

    const trends = {
        rising: "Rising",
        falling: "Falling",
        stable: "Stable",
        mixed: "Mixed",
        insufficient_data: "Insufficient Data"
    };

    const metric = (label, value) => `
        <div style="
            border:1px solid var(--border,rgba(128,128,128,.2));
            padding:14px;
            border-radius:10px;
        ">
            <div style="font-size:11px;color:var(--muted);margin-bottom:8px;">
                ${label}
            </div>
            <div style="font-size:21px;font-weight:700;">
                ${value}
            </div>
        </div>`;

    const rows = Object.entries(labels).map(([key, label]) => {

        const c = categories[key] || {};

        return `
        <tr>
            <td style="padding:10px;">${label}</td>
            <td>${number(c.current, "x")}</td>
            <td>${signed(c.net_change, "x")}</td>
            <td>${signed(c.growth_pct, "%")}</td>
            <td>${trends[c.trend] || "Unavailable"}</td>
            <td>${Number(c.snapshot_count || 0)}</td>
        </tr>`;

    }).join("");

    const warnings = Object.entries(categories).filter(([k])=>labels[k]).flatMap(
        ([key, value]) => (value.warnings || []).map(
            warning => `${labels[key] || key}: ${warning}`
        )
    );

    return `
    <div class="block">

        <p class="block-title">Subscription Intelligence</p>

        <div class="section-subtitle" style="margin-bottom:16px;">
            Latest known category values. Changes compare the first and last available observations.
        </div>

        <div style="
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(145px,1fr));
            gap:10px;
        ">
            ${metric("Overall Subscription", number(overall.current, "x"))}
            ${metric("Historical Growth", signed(overall.growth_pct, "%"))}
            ${metric("Latest Growth Rate", signed(overall.growth_rate_per_hour, "x/hr"))}
            ${metric("Demand Acceleration", signed(overall.acceleration_per_hour_squared, "x/hr\u00b2"))}
            ${metric("Category Coverage", number(100 * known.length / keys.length, "%"))}
            ${metric("Highest Category Multiple", best.length ? best.map(k=>labels[k]).join(" / ")+" "+number(top,"x") : "&mdash;")}
        </div>

        <div style="margin-top:20px;overflow-x:auto;">
            <table style="width:100%;font-size:12px;text-align:left;border-collapse:collapse;">
                <thead>
                    <tr style="color:var(--muted);">
                        <th style="padding:10px;">Category</th>
                        <th>Latest Known</th>
                        <th>Change</th>
                        <th>Growth</th>
                        <th>Trend</th>
                        <th>Snapshots</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>

        ${warnings.length ? `
            <div style="margin-top:16px;color:#f59e0b;font-size:12px;">
                <strong>Data Observations</strong>
                ${warnings.map(w => `<div>${escapeHTML(w)}</div>`).join("")}
            </div>
        ` : ""}

        <div style="margin-top:16px;font-size:12px;color:var(--muted);line-height:1.6;">
            Missing values are not treated as zero.
            Latest known category values may come from different observations.
            Category multiples do not represent invested amounts.
            Historical demand does not guarantee listing performance.
        </div>

    </div>`;
}


function normalizeCompanyHistory(history) {
    if (!history) return null;

    const a = {
        ...history,
        ...(history.analytics || {})
    };

    const gmpRows = a.gmp_history || [];

    const subRows = (a.subscription_history || []).map(row => ({
        ...row,
        overall: row.overall ?? row.value ?? null
    }));

    const analytics = {
        ...a,
        snapshot_count: a.gmp_snapshot_count
            ?? a.snapshot_count
            ?? gmpRows.length,
        trend: a.gmp_trend ?? a.trend ?? null,

        highest_gmp: a.high_gmp ?? a.highest_gmp ?? null,
        lowest_gmp: a.low_gmp ?? a.lowest_gmp ?? null,
        gmp_change_total: a.total_gmp_change ?? a.gmp_change_total ?? null,

        gmp_history: gmpRows,
        subscription_history: subRows
    };

    return {
        ...history,
        ...analytics,
        analytics
    };
}

function renderResult(data, history, financials){
  history = normalizeCompanyHistory(history);


  const gmp = data.gmp_value;
  
  const analytics = {...(history?.analytics || {})};

  if(Number.isFinite(gmp)){
    analytics.current_gmp=gmp

    const a=(data.points81||[])
      .map(x=>x[1])
      .filter(Number.isFinite)

    if(
      a.length &&
      a.at(-1)===gmp &&
      !analytics.snapshot_count
    ){
      analytics.snapshot_count=a.length
      analytics.highest_gmp=Math.max(...a)
      analytics.lowest_gmp=Math.min(...a)

      if(a.length>1){
        const diff=+(gmp-a.at(-2)).toFixed(2)

        analytics.gmp_change=diff
        analytics.gmp_change_total=
          +(gmp-a[0]).toFixed(2)

        analytics.trend=
          diff>0?'Rising':
          diff<0?'Falling':'Unchanged'
      }else{
        analytics.trend='First quote'
      }
    }
  }

  const visibleStatus = getCurrentIPOStatus(data);
  const mechanical = buildMechanicalVerdict(data, history, financials);
  const analysisV2 = buildAnalysisV2(data, history, mechanical);
  const decision = buildDecisionIntelligence(data, history, mechanical);
  const gmpPct = Number(data.gmp_pct);
  const sub = Number(data.sub_overall);

  const gmpClass =
    gmp === null || gmp === undefined
      ? ""
      : Number(gmp)>0?"gmp-positive":Number(gmp)<0?"gmp-negative":"";

  

  const scoreDisplay = mechanical.score === null ? "—" : mechanical.score;
  const scoreToneClass = mechanical.tone === "weak" ? "weak" : mechanical.tone;

  const signalCards = mechanical.signals.map(signal => `
    <div class="signal-card">
      <div class="signal-name">${signal.name}</div>
      <div class="signal-value signal-${signal.tone}">${escapeHTML(String(signal.value))}</div>
      <div class="signal-note">${escapeHTML(signal.note)}</div>
    </div>
  `).join("");

  const estimatedPrice =
       Number.isFinite(gmp)&&Number(data.price)>0
       ?+(Number(data.price)+gmp).toFixed(2)
       :data.estimated_listing_price;
  const estimatedPremium = data.gmp_pct ?? data.estimated_listing_premium;
  const lotInvestment = data.lot_investment;

  const pre = visibleStatus === "upcoming";

  const dateText = v => {

    const d = v && parseIPODate(v,false);

    return d && Number.isFinite(d.getTime())
      ? d.toLocaleDateString("en-IN",{
          day:"numeric",
          month:"short",
          year:"numeric"
        })
      : "TBA";
  };

  const phase =
    pre ? "Opens" :
    visibleStatus === "closed" ? "Closed" :
    visibleStatus === "listed" ? "Listed" :
    "Closes";

  const focusDate =
    pre ? data.open_date :
    visibleStatus === "listed"
      ? data.listing_date
      : data.close_date;

  const opening =
    pre && data.open_date &&
    parseIPODate(data.open_date,false);

  const today = new Date();

  const wait = opening
    ? Math.round(
        (
          opening.setHours(0,0,0,0)
          - today.setHours(0,0,0,0)
        ) / 86400000
      )
    : 0;

  const line = (history?.gmp_history || [])
    .map(r => nullableNumber(r.value))
    .filter(Number.isFinite)
    .slice(-30);

  const low = Math.min(...line);
  const high = Math.max(...line);

  const points = line.map((v,j) => [
    j * 100 / Math.max(1,line.length-1),
    high === low
      ? 12
      : 22 - 20 * (v-low)/(high-low)
  ].join(",")).join(" ");

  const demand = pre
    ? '<div class="iq-pre">Subscription opens '
      + dateText(data.open_date)
      + (wait > 0 ? ' (in '+wait+'d)' : '')
      + '. Demand will appear when bids are reported.</div>'

    : decision.categoryRows.map(([label,v]) => {

        const field =
          data.data_quality?.fields?.[
            "sub_" + label.toLowerCase()
          ];

        const source = v == null
          ? "Unavailable"
          : [
              field?.source,
              field?.status === "historical"
                ? "Historical" : ""
            ].filter(Boolean).join(" / ");

        return `
          <div>
            <span>${label}</span>

            <b>${v == null
                ? "&mdash;"
                : v.toFixed(2)+"x"}</b>

            ${v == null ? "" : `
              <meter
                aria-label="${label} demand up to 1x"
                max="1"
                value="${Math.min(1,v)}">
              </meter>
            `}

            <small>${escapeHTML(source)}</small>
          </div>
        `;

      }).join("");

  resultBox.innerHTML = `

    <div class="analysis-hero">
      <button type="button" class="analysis-back" id="backToDashboard">← Back to Dashboard</button>
      


<div class="analysis-title">
${escapeHTML(currentGmpDisplayName(data.company))}
</div>

<div class="analysis-subtitle">
${plain(statusDisplay(visibleStatus))}
 &middot; Updated ${formatDate(data.fetched_at)}
</div>


<details class="call53"
 data-tone="${pre?'neutral':mechanical.actionTone}">

 <summary>
 Model &middot;
 ${pre?'UPCOMING':escapeHTML(mechanical.action)}
 &#9662;
 </summary>

 <p>
 ${pre?'Bidding has not opened.':
 visibleStatus==='listed'?'Trading has started.':
 visibleStatus==='closed'?'Bidding has ended.':
 mechanical.score==null?'Too little data to rate this IPO.':
 'Score '+mechanical.score+'/100. Apply requires 75 points, 70% market coverage and no data flags. Under 50% coverage means Wait. Annual revenue and profit growth each add up to 5 points when available. Peer P/E is context only. Input coverage is '+mechanical.confidence+'%.'}
 ${mechanical.signals.map(x=>escapeHTML(x.name+" "+Number(x.score.toFixed(1))+"/"+x.max)).join(" &middot; ")}
 This is a screening result. No application is submitted.
 </p>

</details>
</div>

${companyFacts52(data,financials,mechanical,history)}

<div class="detail-grid">
      ${gmp !== null && gmp !== undefined ? `
        <div class="block">
          <p class="block-title">Grey Market Premium</p>
          <div class="gmp-main">
            <div>
              <div class="gmp-big ${gmpClass}">${Number(gmp) > 0 ? "+" : ""}₹${gmp}</div>
              <div class="gmp-pct">${data.gmp_pct !== null && data.gmp_pct !== undefined ? `${data.gmp_pct}% of issue price` : "Percentage unavailable"}</div>
            </div>
            <div class="gmp-range">
              ${data.gmp_range_low !== null && data.gmp_range_low !== undefined ? `Range<br>₹${data.gmp_range_low} – ₹${data.gmp_range_high}` : "No range"}
            </div>
          </div>
          <div class="gmp-asof">As of ${plain(data.gmp_as_of)} · Anchor: ${data.anchor === true ? "Yes" : data.anchor === false ? "No" : "Unknown"}</div>
        </div>` : ""}

      ${(analytics.snapshot_count || Number.isFinite(gmp)) ? `
        <div class="block">
          <p class="block-title">GMP Analytics</p>
          <div class="analytics">
            <div class="metric"><div class="metric-label">Current</div><div class="metric-value">${money(analytics.current_gmp)}</div></div>
            <div class="metric"><div class="metric-label">High</div><div class="metric-value">${money(analytics.highest_gmp)}</div></div>
            <div class="metric"><div class="metric-label">Low</div><div class="metric-value">${money(analytics.lowest_gmp)}</div></div>
            <div class="metric"><div class="metric-label">Trend</div><div class="metric-value">${plain(analytics.trend)}</div></div>
          </div>
          <div style="margin-top:10px;color:var(--muted);font-size:10px">
            ${analytics.snapshot_count ?? 0} historical snapshots · GMP change: ${money(analytics.gmp_change)} · total change: ${money(analytics.gmp_change_total)}
          </div>
        </div>` : ""}

      <div class="block">
        <p class="block-title">IPO Details</p>
        <div style="display:grid;gap:10px;font-size:12px">
          <div><span style="color:var(--muted)">IPO Size</span><strong style="float:right">${plain(data.ipo_size)}</strong></div>
          <div><span style="color:var(--muted)">Lot Size</span><strong style="float:right">${plain(data.lot_size)}</strong></div>
          <div><span style="color:var(--muted)">Listing Date</span><strong style="float:right">${formatIPODate(data.listing_date)}</strong></div>
          <div><span style="color:var(--muted)">GMP-based estimate</span><strong style="float:right">${money(estimatedPrice)}</strong></div>
          <div><span style="color:var(--muted)">Estimated Premium</span><strong style="float:right">${estimatedPremium === null || estimatedPremium === undefined ? "—" : `${estimatedPremium}%`}</strong></div>
        </div>
      </div>
    </div>

    ${history?.gmp_history?.length ? `
      <div class="block history-card">
        <div class="history-head">
          <div>
            <p class="block-title" style="margin-bottom:4px">GMP History</p>
            <div class="section-subtitle">Historical grey-market premium snapshots</div>
          </div>
          <div class="history-badge" id="historyTrendBadge">—</div>
        </div>
        <div class="history-chart" id="historyChart"><div class="empty">Loading chart…</div></div>
        <div class="history-summary" id="historySummary"></div>
      </div>
    ` : ""}

    ${history?.subscription_history?.length ? `
      <div class="block history-card">
        <div class="history-head">
          <div>
            <p class="block-title" style="margin-bottom:4px">Subscription History</p>
            <div class="section-subtitle">How demand changed across snapshots</div>
          </div>
        </div>
        <div class="subscription-history-chart" id="subscriptionHistoryChart"><div class="empty">Loading chart…</div></div>
        <div class="history-note">Only categories actually returned by the scraper are plotted.</div>
      </div>
    ` : ""}

    ${history?.analytics?.gmp_momentum ? renderMomentumIntelligence(history) : ""}

    
    <span id="iv78CompanyIdentity"
          data-company="${escapeHTML(data.company || '')}"
          hidden></span>

    

    ${renderQuantResearch61(financials,history)}

    ${renderAnnualFinancialPerformance(financials)}
    ${renderFinancialObservationsV79(financials)}
    ${renderFinancialRiskV80(financials)}
${renderProfessionalValuation(financials)}
    ${renderResearchNarrative(data)}
${renderAIResearch(data)}
${renderMarketAnomalies(data)}

    ${renderCompanyIntelligence(financials)}
    ${renderDocumentResearch(data)}
    

    

  `;

  resultBox.classList.add("show");
  window.panels83?.(resultBox,data);

  const goToDashboard = () => {
    resultBox.classList.remove("show");
    resultBox.innerHTML = "";
    errorBox.classList.remove("show");
    input.value = "";
    window.scrollTo({top:0, behavior:"smooth"});
  };

  const backButton = document.getElementById("backToDashboard");
  if(backButton){
    backButton.addEventListener("click", goToDashboard);
  }

  const brandHome = document.getElementById("brandHome");
  if(brandHome){
    brandHome.addEventListener("click", goToDashboard);
    brandHome.addEventListener("keydown", (event) => {
      if(event.key === "Enter" || event.key === " "){
        event.preventDefault();
        goToDashboard();
      }
    });
  }

  renderHistoryCharts(history);

  resultBox.scrollIntoView({behavior:"smooth",block:"start"});
}


function openCompanyAnalysis(company){

  const name = String(company || "").trim();

  if(!name){
    return;
  }

  input.value = name;
  closeSuggestions();
  rateIPO(true);
}


let lookup58=0;
async function rateIPO(scrollToResult = false){

  const company =
    input.value.trim();


  if(!company){

    errorBox.textContent =
      "Enter an IPO/company name first.";

    errorBox.classList.add("show");

    return;
  }


  errorBox.classList.remove("show");

  resultBox.classList.remove("show");

  const ticket=++lookup58;
  btn.disabled = true;

  statusBox.classList.add("show");


  try{

    const response =
      await fetch(
        `/api/ipo/${encodeURIComponent(company)}`
      );


    if(!response.ok){

      throw new Error(
        `Server returned ${response.status}`
      );

    }


    const data =
      await response.json();


    let history = null;
    let financials = null;

    const resolvedCompany = String(data.company || company).trim();

    const historyPromise = fetch(
        `/api/ipo/${encodeURIComponent(resolvedCompany)}/history`,{signal:AbortSignal.timeout(15000)}
    )
    .then(async r => {
        if (!r.ok) {
            console.warn("History API:", r.status, resolvedCompany);
            return null;
        }

        const payload = await r.json();

        return {
            ...(payload.analytics || {}),
            ...payload
        };
    })
    .catch(error => {
        console.warn("History request failed:", error);
        return null;
    });
    const financialPromise = fetch(`/api/ipo/${encodeURIComponent(resolvedCompany)}/financials`,{signal:AbortSignal.timeout(25000)}).then(async r => r.ok ? await r.json() : null).catch(() => null);
    [history, financials] = await Promise.all([historyPromise, financialPromise]);

    if(ticket!==lookup58) return;
    renderResult(data, history, financials);

    if(scrollToResult){
      setTimeout(() => {
        resultBox.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      }, 50);
    }


  }catch(error){

    if(ticket!==lookup58) return;
    errorBox.textContent =
      "Something went wrong: " +
      error.message;

    errorBox.classList.add("show");

  }finally{

    if(ticket===lookup58){ statusBox.classList.remove("show"); btn.disabled = false; }

  }

}




// V6 COMPANY RESEARCH INTEGRATION

(function () {

    if (typeof renderResult !== "function") {
        console.warn("V6: Company renderer unavailable");
        return;
    }

    const originalRenderResult = renderResult;

    renderResult = function (...args) {

        const result = originalRenderResult.apply(
            this, args
        );

        function attachResearch() {

            const data = args[0] || {};

            const company = data.company;

            if (!company) return;

            const anchor = document.querySelector(
                ".iv-valuation-panel"
            );

            if (!anchor || !anchor.parentElement) return;

            const container = anchor.parentElement;

            const previous = container.querySelector(
                "#iv6CompanyResearch"
            );

            if (previous) previous.remove();

            const panel = document.createElement("section");

            panel.id = "iv6CompanyResearch";
            panel.className = "iv6-panel";

            const title = document.createElement("h3");

            title.className = "iv6-title";
            title.textContent = "Extended Financial Research";

            const description = document.createElement("p");

            description.className = "iv6-subtitle";

            description.textContent =
                "Sector analysis, valuation evidence and official documents";

            const button = document.createElement("button");

            button.type = "button";
            button.className = "iv6-button";
            button.textContent = "Load Extended Research";

            const output = document.createElement("div");

            output.className = "iv6-stack";

            button.addEventListener("click", async () => {

                if (!window.IPOResearchV6) {

                    output.textContent =
                        "Research module unavailable.";

                    return;
                }

                button.disabled = true;
                button.textContent = "Loading Research...";

                try {

                    await window.IPOResearchV6
                        .loadCompanyResearch(
                            company, output
                        );

                } finally {

                    button.disabled = false;
                    button.textContent = "Refresh Research";
                }

            });

            panel.append(
                title, description, button, output
            );

            container.append(panel);
        }

        if (result && typeof result.then === "function") {

            result.then(
                attachResearch,
                () => {}
            );

        } else {

            requestAnimationFrame(attachResearch);
        }

        return result;
    };

})();


// V6 PROFESSIONAL PEER STATISTICS

(function () {

    if (typeof renderResult !== "function") return;

    const original = renderResult;

    renderResult = function (...args) {

        const result = original.apply(this, args);

        const financials = args[2];

        if (!financials) return result;

        const stats = financials.peer_statistics;

        const panel = document.querySelector(
            ".iv-valuation-panel"
        );

        if (!panel) return result;

        panel.querySelector(
            ".iv6-peer-statistics"
        )?.remove();

        if (!stats || !stats.available) return result;

        const section = document.createElement("section");

        section.className = "iv6-peer-statistics";

        const heading = document.createElement("h3");

        heading.textContent = "Peer Valuation Distribution";

        section.appendChild(heading);

        const grid = document.createElement("div");

        grid.className = "iv6-peer-grid";

        const format = (value, suffix = "") =>
            typeof value === "number" &&
            Number.isFinite(value)
                ? value.toFixed(2) + suffix
                : "Unavailable";

        const metrics = [
            ["Issuer P/E", format(stats.issuer_pe, "x")],
            ["Peer Mean", format(stats.mean_pe, "x")],
            ["Peer Median", format(stats.median_pe, "x")],
            ["Minimum P/E", format(stats.minimum_pe, "x")],
            ["Maximum P/E", format(stats.maximum_pe, "x")],
            ["Standard Deviation",
                format(stats.standard_deviation, "x")],
            ["Premium to Median",
                format(stats.premium_to_median_pct, "%")],
            ["Peer Percentile",
                format(stats.peer_percentile, "%")],
            ["Peer Companies", String(stats.peer_count)]
        ];

        metrics.forEach(([label, value]) => {

            const item = document.createElement("div");

            item.className = "iv6-peer-metric";

            const name = document.createElement("span");
            name.textContent = label;

            const number = document.createElement("strong");
            number.textContent = value;

            item.append(name, number);

            grid.appendChild(item);

        });

        section.appendChild(grid);

        const note = document.createElement("p");

        note.className = "iv6-peer-note";

        note.textContent =
            "Descriptive peer comparison. Accounting-period " +
            "comparability and source figures are not " +
            "independently verified.";

        section.appendChild(note);

        if (stats.source) {

            const source = document.createElement("p");

            source.className = "iv6-peer-note";

            source.textContent = "Source: " + stats.source;

            section.appendChild(source);

        }

        panel.appendChild(section);

        return result;

    };

})();


// V6 CUSTOMER CONCENTRATION

(function () {

    if (typeof renderResult !== "function") return;

    const original = renderResult;

    renderResult = function (...args) {

        const result = original.apply(this, args);

        const panel = document.querySelector(
            ".iv-valuation-panel"
        );

        if (!panel) return result;

        panel.querySelector(
            ".iv6-customer-concentration"
        )?.remove();

        const evidence =
            args[2]?.business_document_evidence;

        const data = evidence?.customer_concentration;

        if (!data) return result;

        const section = document.createElement("section");

        section.className =
            "iv6-peer-statistics iv6-customer-concentration";

        const title = document.createElement("h3");

        title.textContent = "Customer Concentration";

        section.appendChild(title);

        Object.keys(data)
            .filter(key => /^FY\d{4}$/.test(key))
            .sort()
            .forEach(year => {

                const value = data[year];

                if (
                    typeof value !== "number" ||
                    !Number.isFinite(value) ||
                    value < 0 || value > 100
                ) return;

                const row = document.createElement("div");

                row.style.margin = "14px 0";

                const label = document.createElement("div");

                label.textContent =
                    year + " - " + value.toFixed(2) + "%";

                const track = document.createElement("div");

                track.style.cssText =
                    "height:12px;border-radius:5px;" +
                    "background:rgba(128,128,128,.15);" +
                    "margin-top:6px;";

                const bar = document.createElement("div");

                bar.style.cssText =
                    "height:100%;border-radius:5px;" +
                    "background:#528bff;width:" + value + "%;";

                track.appendChild(bar);

                row.append(label, track);

                section.appendChild(row);

            });

        const note = document.createElement("p");

        note.className = "iv6-peer-note";

        note.textContent =
            "Top 10 customers as a percentage of revenue " +
            "from operations. Historical DRHP evidence, PDF page " +
            data.source_page +
            ". Current issue applicability is unverified.";

        section.appendChild(note);

        panel.appendChild(section);

        return result;

    };

})();


// V6 HISTORICAL FINANCIAL PRESENTATION

(function () {

    if (typeof renderResult !== "function") return;

    const previousRender = renderResult;

    renderResult = function (...args) {

        const result = previousRender.apply(this, args);

        const evidence = args[2]?.historical_financial_evidence;

        document.querySelectorAll(
            ".iv6-historical-financial"
        ).forEach(node => node.remove());

        if (!evidence?.available) return result;

        const anchor = document.querySelector(
            ".iv-valuation-panel"
        );

        if (!anchor) return result;

        const panel = document.createElement("section");

        panel.className =
            "iv-valuation-panel iv6-historical-financial";

        function add(tag, text, parent = panel) {

            const node = document.createElement(tag);

            node.textContent = text;

            parent.appendChild(node);

            return node;

        }

        add("h3", "Historical Financial Intelligence");

        add(
            "p",
            "DRHP evidence | " + evidence.latest_period +
            " | Separate from current financials"
        );

        const grid = document.createElement("div");

        grid.className = "iv6-historical-grid";

        panel.appendChild(grid);

        const definitions = {

            revenue_growth: ["Revenue Growth", "%"],
            eps_growth: ["Basic EPS Growth", "%"],
            free_cash_flow: ["Free Cash Flow", " Cr"],
            effective_tax_rate: ["Effective Tax Rate", "%"],
            debt_equity: ["Debt / Equity", "x"],
            net_debt: ["Net Debt", " Cr"],
            interest_coverage: ["Interest Coverage", "x"],
            ebitda_margin: ["EBITDA Margin", "%"],
            net_debt_to_ebitda: ["Net Debt / EBITDA", "x"],
            after_tax_roce_proxy: ["After-tax ROCE Proxy", "%"]

        };

        Object.entries(definitions).forEach(([key, def]) => {

            const value = evidence.metrics?.[key];

            if (
                typeof value !== "number" ||
                !Number.isFinite(value)
            ) return;

            const item = document.createElement("div");

            item.className = "iv6-historical-metric";

            add("small", def[0], item);

            add(
                "strong",
                value.toFixed(2) + def[1],
                item
            );

            grid.appendChild(item);

        });

        const details = document.createElement("details");

        add("summary", "Historical Financial Statements", details);

        const wrapper = document.createElement("div");

        wrapper.className = "iv6-responsive-table";

        const table = document.createElement("table");

        const rows = evidence.financials || [];

        const header = table.insertRow();

        add("th", "Metric", header);

        rows.forEach(row => {

            add("th", row.period, header);

        });

        add("th", "PDF Page", header);

        const fields = {

            revenue: "Operating Revenue",
            ebit: "EBIT",
            ebitda: "EBITDA",
            profit_before_tax: "Profit Before Tax",
            interest_expense: "Finance Cost",
            tax_expense: "Tax Expense",
            eps: "Basic EPS",
            diluted_eps: "Diluted EPS",
            operating_cash_flow: "Operating Cash Flow",
            capex: "Capital Expenditure",
            cash: "Cash Balance",
            borrowings: "Borrowings",
            net_worth: "Net Worth",
            average_capital_employed: "Average Capital Employed"

        };

        Object.entries(fields).forEach(([key, label]) => {

            if (!rows.some(row => Number.isFinite(row[key]))) {
                return;
            }

            const tr = table.insertRow();

            const unit = ["eps", "diluted_eps"].includes(key)
                ? " (INR/share)"
                : " (INR Cr)";

            add("td", label + unit, tr);

            rows.forEach(row => {

                const value = row[key];

                add(
                    "td",
                    Number.isFinite(value)
                        ? value.toFixed(2)
                        : "Unavailable",
                    tr
                );

            });

            add(
                "td",
                String(evidence.source_pages?.[key] ?? "-"),
                tr
            );

        });

        wrapper.appendChild(table);

        details.appendChild(wrapper);

        panel.appendChild(details);

        const notes = add(
            "p",
            "Historical DRHP evidence. Accounting basis and " +
            "current issue not independently verified. " +
            "Excluded from current scoring. " +
            "After-tax ROCE proxy is not verified ROIC."
        );

        notes.className = "iv6-historical-note";

        add(
            "p",
            "PEG and EV/EBITDA remain unavailable without " +
            "comparable valuation inputs."
        );

        anchor.insertAdjacentElement("afterend", panel);

        return result;

    };

})();



// V6 AUTOMATIC FINANCIAL ANALYTICS UI

(function () {

    const previous = renderResult;

    const labels = {
        revenue_growth: "Revenue Growth",
        eps_growth: "EPS Growth",
        ebitda_margin: "EBITDA Margin",
        debt_equity: "Debt / Equity",
        interest_coverage: "Interest Coverage",
        free_cash_flow: "Free Cash Flow",
        average_equity_roe: "Average Equity ROE"
    };

    function element(tag, text, className) {

        const node = document.createElement(tag);

        if (text !== undefined)
            node.textContent = text;

        if (className)
            node.className = className;

        return node;
    }

    function formatMetric(key, value) {

        if (typeof value !== "number" ||
            !Number.isFinite(value))
            return "Unavailable";

        if (key === "debt_equity" ||
            key === "interest_coverage")
            return value.toFixed(2) + "x";

        if (key === "free_cash_flow")
            return "INR " + value.toFixed(2) + " Cr";

        return value.toFixed(2) + "%";
    }

    renderResult = function (...args) {

        const returned = previous.apply(this, args);

        const root = document.querySelector("#resultBox");

        if (!root) return returned;

        root.querySelectorAll(
            ".iv6-extracted-analytics"
        ).forEach(node => node.remove());

        const data = args[2]?.extracted_financial_analytics;

        if (!data?.available) return returned;

        const panel = element(
            "section",
            undefined,
            "iv-valuation-panel iv6-extracted-analytics"
        );

        panel.append(
            element("h3", "Automatic Document Financial Analytics"),
            element(
                "p",
                "Historical document evidence. Accounting basis and current issue identity require confirmation.",
                "iv6-extracted-note"
            )
        );

        for (const analysis of data.analyses || []) {

            panel.append(element(
                "h4",
                analysis.period + " | " +
                analysis.available_metrics + "/" +
                analysis.total_metrics + " metrics"
            ));

            const grid = element(
                "div", undefined, "iv6-extracted-grid"
            );

            for (const [key, value] of Object.entries(
                analysis.metrics || {}
            )) {

                const item = element(
                    "div", undefined, "iv6-extracted-metric"
                );

                item.append(
                    element("span", labels[key] || key),
                    element("strong", formatMetric(key, value))
                );

                grid.append(item);
            }

            panel.append(grid);
        }

        const details = element("details");

        details.append(element(
            "summary",
            "Underlying financial evidence (" +
            (data.source_rows || []).length + " records)"
        ));

        const table = element("table");
        const head = element("thead");
        const header = element("tr");

        for (const label of [
            "Metric", "Period", "Value",
            "Unit", "PDF Page", "Accounting Basis"
        ]) {

            const th = element("th", label);
            th.scope = "col";
            header.append(th);
        }

        head.append(header);
        table.append(head);

        const body = element("tbody");

        for (const row of data.source_rows || []) {

            const tr = element("tr");

            for (const value of [
                labels[row.metric] || row.metric,
                row.period,
                row.value,
                row.normalized_unit,
                (row.source_pages || [row.source_page]).join(", "),
                row.accounting_basis
            ]) {

                tr.append(element(
                    "td", String(value ?? "Unavailable")
                ));
            }

            body.append(tr);
        }

        table.append(body);
        details.append(table);
        panel.append(details);

        panel.append(element(
            "p",
            "Conflicting records excluded: " +
            (data.conflicts || []).length +
            ". Historical research only; excluded from current scoring.",
            "iv6-extracted-note"
        ));

        const anchor = root.querySelector(
            ".iv6-historical-financial"
        ) || root.querySelector(".iv-valuation-panel");

        if (anchor)
            anchor.after(panel);
        else
            root.append(panel);

        return returned;
    };

})();



// V6 SUPPLEMENTAL FINANCIAL PRESENTATION

(function () {

    if (typeof renderResult !== "function") return;

    const previousRender = renderResult;

    renderResult = function (...args) {

        const result = previousRender.apply(this, args);

        const root = document.querySelector("#resultBox");

        if (!root) return result;

        const extracted =
            args[2]?.extracted_financial_analytics;

        const panel = root.querySelector(
            ".iv6-extracted-analytics"
        );

        if (!panel || !extracted) return result;

        panel.querySelector(
            ".iv6-supplemental-financial"
        )?.remove();

        const analyses =
            extracted.supplemental_analyses || [];

        if (!analyses.length) return result;

        const section = document.createElement("section");

        section.className = "iv6-supplemental-financial";

        const heading = document.createElement("h3");

        heading.textContent =
            "Additional Document Financial Metrics";

        section.appendChild(heading);

        const labels = {

            operating_cash_flow:
                ["Operating Cash Flow", " Cr"],

            capex:
                ["Capital Expenditure", " Cr"],

            free_cash_flow:
                ["Free Cash Flow", " Cr"],

            basic_eps:
                ["Basic EPS", " INR/share"],

            diluted_eps:
                ["Diluted EPS", " INR/share"],

            eps_growth:
                ["EPS Growth", "%"],

            cash:
                ["Closing Cash", " Cr"]
        };

        for (const analysis of analyses) {

            const period = document.createElement("p");

            period.className = "iv6-financial-period";

            period.textContent =
                analysis.period + " | " +
                analysis.accounting_basis;

            section.appendChild(period);

            const grid = document.createElement("div");

            grid.className = "iv6-supplemental-grid";

            for (const [key, config] of Object.entries(labels)) {

                const item = document.createElement("div");

                item.className = "iv6-supplemental-card";

                const label = document.createElement("span");

                label.textContent = config[0];

                const value = document.createElement("strong");

                const number = analysis.metrics?.[key];

                value.textContent =
                    typeof number === "number"
                    && Number.isFinite(number)
                    ? number.toLocaleString("en-IN", {
                        maximumFractionDigits: 4
                    }) + config[1]
                    : "Unavailable";

                item.append(label, value);

                grid.appendChild(item);
            }

            section.appendChild(grid);
        }

        const note = document.createElement("p");

        note.className = "iv6-supplemental-note";

        note.textContent =
            "Historical evidence only. Accounting periods " +
            "and bases are kept separate. FCF equals operating " +
            "cash flow less extracted capital expenditure. " +
            "Other investment outflows may be excluded. " +
            "Not independently verified or used in current scoring.";

        section.appendChild(note);

        const details = document.createElement("details");

        const summary = document.createElement("summary");

        const rows = extracted.supplemental_source_rows || [];

        summary.textContent =
            "Supplemental source evidence (" +
            rows.length + " records)";

        details.appendChild(summary);

        const table = document.createElement("table");

        const head = table.createTHead().insertRow();

        for (const label of [
            "Metric", "Period", "Value",
            "Unit", "Basis", "PDF Page"
        ]) {

            const th = document.createElement("th");

            th.textContent = label;
            th.scope = "col";

            head.appendChild(th);
        }

        const body = table.createTBody();

        for (const row of rows) {

            const tr = body.insertRow();

            for (const value of [
                row.metric,
                row.period,
                row.value,
                row.normalized_unit,
                row.accounting_basis,
                row.source_page
            ]) {

                tr.insertCell().textContent =
                    value ?? "Unavailable";
            }
        }

        details.appendChild(table);

        section.appendChild(details);

        panel.appendChild(section);

        return result;
    };

})();



// V7 STANDARDIZED COVERAGE UI

(function () {

    const originalRender = renderResult;

    renderResult = function (...args) {

        const result = originalRender.apply(this, args);

        const financials = args[2] || {};

        const coverage =
            financials.standardized_financial_coverage;

        const root = document.getElementById("resultBox");

        if (!root || !coverage) return result;

        root.querySelector(
            ".iv7-standardized-coverage"
        )?.remove();

        const panel = document.createElement("section");

        panel.className =
            "iv-valuation-panel iv7-standardized-coverage";

        const heading = document.createElement("h3");

        heading.textContent = "Data Quality - Financial Coverage";

        panel.appendChild(heading);

        const percentage = Math.max(
            0,
            Math.min(100, Number(coverage.coverage_pct) || 0)
        );

        const summary = document.createElement("div");

        summary.className = "iv7-coverage-summary";

        summary.textContent =
            percentage.toFixed(2) + "% Financial Metric Availability";

        panel.appendChild(summary);

        const track = document.createElement("div");

        track.className = "iv7-coverage-track";

        const fill = document.createElement("div");

        fill.className = "iv7-coverage-fill";

        fill.style.width = percentage + "%";

        track.appendChild(fill);
        panel.appendChild(track);

        const grid = document.createElement("div");

        grid.className = "iv7-coverage-grid";

        const groups = [
            ["Available", coverage.available_metrics || []],
            ["Missing", coverage.missing_metrics || []],
            ["Invalid", coverage.invalid_metrics || []]
        ];

        groups.forEach(([label, metrics]) => {

            const card = document.createElement("div");

            const value = document.createElement("strong");

            value.textContent = metrics.length;

            const caption = document.createElement("span");

            caption.textContent = label;

            card.append(value, caption);
            grid.appendChild(card);

        });

        panel.appendChild(grid);

        const details = document.createElement("details");

        const title = document.createElement("summary");

        title.textContent = "View Financial Metric Breakdown";

        details.appendChild(title);

        groups.forEach(([label, metrics]) => {

            const h = document.createElement("h4");

            h.textContent = label + " (" + metrics.length + ")";

            const list = document.createElement("p");

            list.textContent = metrics.length
                ? metrics.map(
                    x => x.replace(/_/g, " ")
                ).join(", ")
                : "None";

            details.append(h, list);

        });

        panel.appendChild(details);

        const note = document.createElement("p");

        note.className = "iv7-coverage-note";

        note.textContent =
            "Fixed 33-metric availability audit. " +
            "Coverage does not establish financial accuracy, " +
            "independent verification or investment quality. " +
            "Some metrics may not apply to every sector.";

        panel.appendChild(note);

        root.appendChild(panel);

        return result;

    };

})();



// V7 MULTI PROVIDER FINANCIAL UI

(function () {

    const original = renderResult;

    renderResult = function (...args) {

        const result = original.apply(this, args);

        const data = args[2] || {};

        const secondary =
            data.secondary_financial_provider || {};

        const comparison =
            data.financial_provider_comparison || {};

        const root =
            document.getElementById("resultBox");

        if (!root || !data.financial_provider_comparison) {
            return result;
        }

        root.querySelector(
            ".iv7-provider-financial"
        )?.remove();

        const panel = document.createElement("section");

        panel.className =
            "iv-valuation-panel iv7-provider-financial";

        function element(tag, text, className) {

            const node = document.createElement(tag);

            if (text !== undefined) {
                node.textContent = String(text);
            }

            if (className) {
                node.className = className;
            }

            return node;
        }

        function format(value) {

            if (
                typeof value !== "number" ||
                !Number.isFinite(value)
            ) {
                return "Unavailable";
            }

            return value.toLocaleString("en-IN", {
                maximumFractionDigits: 2
            });
        }

        panel.appendChild(
            element("h3", "Multi-Provider Financial Evidence")
        );

        const providers = element(
            "div", undefined, "iv7-provider-grid"
        );

        [
            ["Primary Provider", comparison.primary_available],
            ["IPOWatch", comparison.secondary_available]
        ].forEach(([name, available]) => {

            const card = element(
                "div", undefined, "iv7-provider-card"
            );

            card.appendChild(element("small", name));

            card.appendChild(
                element(
                    "strong",
                    available ? "Available" : "Unavailable",
                    available
                        ? "iv7-provider-available"
                        : "iv7-provider-unavailable"
                )
            );

            providers.appendChild(card);
        });

        panel.appendChild(providers);

        if (secondary.available) {

            panel.appendChild(
                element(
                    "p",
                    "Secondary financial statements. " +
                    "Accounting basis: " +
                    (secondary.accounting_basis || "Unconfirmed") +
                    ". Units: " +
                    (secondary.unit || "Unconfirmed") +
                    ". Figures are not independently verified.",
                    "iv7-provider-note"
                )
            );

            const table = element("table");

            const rows = secondary.financials || [];

            const metrics = [
                ["total_assets", "Total Assets"],
                ["total_income", "Total Income"],
                ["revenue", "Operating Revenue"],
                ["pat", "Profit After Tax"],
                ["ebitda", "EBITDA"],
                ["net_worth", "Net Worth"],
                ["borrowings", "Borrowings"],
                ["reserves", "Reserves"],
                ["eps", "EPS"]
            ];

            const header = element("tr");

            header.appendChild(element("th", "Metric"));

            rows.forEach(row => {

                header.appendChild(
                    element(
                        "th",
                        row.period +
                        (
                            row.period_type === "interim"
                            ? " (Interim)"
                            : ""
                        )
                    )
                );
            });

            const head = element("thead");

            head.appendChild(header);
            table.appendChild(head);

            const body = element("tbody");

            metrics.forEach(([key, label]) => {

                if (!rows.some(row =>
                    typeof row[key] === "number"
                )) {
                    return;
                }

                const tr = element("tr");

                tr.appendChild(element("td", label));

                rows.forEach(row => {
                    tr.appendChild(
                        element("td", format(row[key]))
                    );
                });

                body.appendChild(tr);
            });

            table.appendChild(body);

            const wrapper = element(
                "div", undefined, "iv7-provider-table"
            );

            wrapper.appendChild(table);
            panel.appendChild(wrapper);

            try {

                const url = new URL(secondary.source_url);

                if (
                    url.protocol === "https:" &&
                    ["ipowatch.in", "www.ipowatch.in"]
                        .includes(url.hostname)
                ) {

                    const link = element(
                        "a", "View financial source"
                    );

                    link.href = url.href;
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";

                    panel.appendChild(link);
                }

            } catch (_) {}
        }

        const discrepancies =
            comparison.material_discrepancies || [];

        const warning = element(
            "div", undefined, "iv7-provider-warning"
        );

        warning.appendChild(
            element(
                "strong",
                discrepancies.length +
                " material provider discrepancies"
            )
        );

        discrepancies.forEach(item => {

            warning.appendChild(
                element(
                    "p",
                    item.period + " | " +
                    item.metric.replace(/_/g, " ") +
                    " | Primary: " +
                    format(item.primary_value) +
                    " | IPOWatch: " +
                    format(item.secondary_value) +
                    " | Difference: " +
                    format(item.difference_pct) + "%"
                )
            );
        });

        warning.appendChild(
            element(
                "small",
                "Values are compared provisionally. " +
                "Conflicting sources are not merged. " +
                "Secondary evidence is excluded from scoring."
            )
        );

        panel.appendChild(warning);

        root.appendChild(panel);

        return result;
    };

})();


// V7 INTERACTIVE FINANCIAL WORKSPACE

(function () {

    const original = renderResult;

    renderResult = function (...args) {

        const result = original.apply(this, args);

        const financials = args[2] || {};
        const secondary =
            financials.secondary_financial_provider || {};

        const root = document.getElementById("resultBox");

        if (!root) return result;

        root.querySelector(
            ".iv7-financial-workspace"
        )?.remove();

        const sources = [];

        if (
            financials.available &&
            Array.isArray(financials.financials) &&
            financials.financials.length
        ) {
            sources.push({
                name: financials.source || "Primary Provider",
                rows: financials.financials
            });
        }

        if (
            secondary.available &&
            Array.isArray(secondary.financials) &&
            secondary.financials.length
        ) {
            sources.push({
                name: "IPOWatch",
                rows: secondary.financials
            });
        }

        if (!sources.length) return result;

        const panel = document.createElement("section");

        panel.className =
            "iv-valuation-panel iv7-financial-workspace";

        function el(tag, text, className) {

            const node = document.createElement(tag);

            if (text !== undefined) {
                node.textContent = String(text);
            }

            if (className) {
                node.className = className;
            }

            return node;
        }

        function valid(v) {
            return typeof v === "number" &&
                Number.isFinite(v);
        }

        function format(v) {
            return valid(v)
                ? v.toLocaleString("en-IN", {
                    maximumFractionDigits: 2
                })
                : "Unavailable";
        }

        function annualRows(source) {

            const groups = new Map();

            source.rows.forEach(row => {

                const match = String(
                    row.period || ""
                ).match(/^FY\s*(20\d{2})$/i);

                if (!match) return;

                if (
                    row.period_type &&
                    row.period_type !== "annual"
                ) return;

                const year = Number(match[1]);

                if (!groups.has(year)) {
                    groups.set(year, []);
                }

                groups.get(year).push(row);
            });

            return Array.from(groups.entries())
                .filter(([year, rows]) => rows.length === 1)
                .map(([year, rows]) => ({
                    ...rows[0],
                    year
                }))
                .sort((a, b) => a.year - b.year);
        }

        panel.appendChild(
            el("h3", "Financial Analysis Workspace")
        );

        panel.appendChild(
            el(
                "p",
                "Explore annual financial trends by source. " +
                "Provider figures remain separate and " +
                "may have unconfirmed units or accounting basis.",
                "iv7-workspace-note"
            )
        );

        const toolbar = el(
            "div", undefined, "iv7-financial-toolbar"
        );

        const providerSelect = el("select");

        providerSelect.setAttribute(
            "aria-label", "Financial provider"
        );

        sources.forEach((source, index) => {

            const option = el("option", source.name);

            option.value = String(index);

            providerSelect.appendChild(option);
        });

        const metrics = [
            ["total_income", "Total Income"],
            ["revenue", "Operating Revenue"],
            ["pat", "Profit After Tax"],
            ["ebitda", "EBITDA"],
            ["net_worth", "Net Worth"],
            ["borrowings", "Borrowings"]
        ];

        const metricSelect = el("select");

        metricSelect.setAttribute(
            "aria-label", "Financial metric"
        );

        const exportButton = el(
            "button", "Export CSV"
        );

        exportButton.type = "button";

        toolbar.append(
            providerSelect,
            metricSelect,
            exportButton
        );

        panel.appendChild(toolbar);

        const output = el("div");

        panel.appendChild(output);

        function selectedSource() {
            return sources[Number(providerSelect.value)];
        }

        function refreshMetrics() {

            const rows = annualRows(selectedSource());

            metricSelect.replaceChildren();

            metrics.forEach(([key, name]) => {

                if (!rows.some(row => valid(row[key]))) {
                    return;
                }

                const option = el("option", name);

                option.value = key;

                metricSelect.appendChild(option);
            });
        }

        function drawChart(rows, metric) {

            const chart = el(
                "div", undefined, "iv7-financial-chart"
            );

            const values = rows
                .map(row => row[metric])
                .filter(valid);

            const maximum = Math.max(
                1,
                ...values.map(Math.abs)
            );

            rows.forEach(row => {

                const value = row[metric];

                const column = el(
                    "div", undefined, "iv7-chart-column"
                );

                column.appendChild(
                    el("strong", format(value))
                );

                const track = el(
                    "div", undefined, "iv7-chart-track"
                );

                if (valid(value)) {

                    const bar = el(
                        "div",
                        undefined,
                        value < 0
                            ? "iv7-chart-bar negative"
                            : "iv7-chart-bar"
                    );

                    bar.style.height =
                        (Math.abs(value) / maximum * 48) + "%";

                    track.appendChild(bar);
                }

                column.appendChild(track);

                column.appendChild(
                    el("small", "FY" + row.year)
                );

                chart.appendChild(column);
            });

            return chart;
        }

        function render() {

            output.replaceChildren();

            const source = selectedSource();
            const rows = annualRows(source);
            const metric = metricSelect.value;

            if (!rows.length || !metric) {

                output.appendChild(
                    el("p", "Annual financial data unavailable.")
                );

                return;
            }

            output.appendChild(
                el(
                    "h4",
                    metricSelect.selectedOptions[0].textContent +
                    " - Annual Trend"
                )
            );

            output.appendChild(
                drawChart(rows, metric)
            );

            const latest = rows[rows.length - 1];

            const previous = rows.find(
                row => row.year === latest.year - 1
            );

            const growth = (
                previous &&
                valid(latest[metric]) &&
                valid(previous[metric]) &&
                previous[metric] > 0
            )
                ? (
                    (latest[metric] - previous[metric]) /
                    previous[metric] * 100
                )
                : null;

            const income = latest.total_income;

            const patMargin = (
                valid(latest.pat) &&
                valid(income) &&
                income > 0
            )
                ? latest.pat / income * 100
                : null;

            const ebitdaMargin = (
                valid(latest.ebitda) &&
                valid(income) &&
                income > 0
            )
                ? latest.ebitda / income * 100
                : null;

            const cards = el(
                "div",
                undefined,
                "iv7-financial-kpis"
            );

            [
                ["Latest FY", "FY" + latest.year],
                [
                    "Selected Metric Growth",
                    valid(growth)
                        ? format(growth) + "%"
                        : "Unavailable"
                ],
                [
                    "PAT / Total Income",
                    valid(patMargin)
                        ? format(patMargin) + "%"
                        : "Unavailable"
                ],
                [
                    "EBITDA / Total Income",
                    valid(ebitdaMargin)
                        ? format(ebitdaMargin) + "%"
                        : "Unavailable"
                ]
            ].forEach(([label, value]) => {

                const card = el(
                    "div", undefined, "iv7-provider-card"
                );

                card.append(
                    el("small", label),
                    el("strong", value)
                );

                cards.appendChild(card);
            });

            output.appendChild(cards);

            output.appendChild(
                el(
                    "small",
                    "Growth requires consecutive annual periods. " +
                    "Calculated ratios are provisional and " +
                    "do not change the existing score."
                )
            );
        }

        providerSelect.addEventListener("change", () => {
            refreshMetrics();
            render();
        });

        metricSelect.addEventListener("change", render);

        exportButton.addEventListener("click", () => {

            const source = selectedSource();
            const rows = annualRows(source);

            const columns = [
                "period",
                ...metrics.map(item => item[0])
            ];

            const csv = [
                columns.join(","),
                ...rows.map(row =>
                    columns.map(key =>
                        key === "period"
                            ? "FY" + row.year
                            : valid(row[key])
                                ? row[key]
                                : ""
                    ).join(",")
                )
            ].join("\r\n");

            const blob = new Blob(
                [csv],
                {type: "text/csv;charset=utf-8"}
            );

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;

            link.download =
                "ipo-financials-" +
                source.name.replace(/[^a-z0-9]+/gi, "-") +
                ".csv";

            document.body.appendChild(link);

            link.click();
            link.remove();

            setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 1000);
        });

        refreshMetrics();
        render();

        root.appendChild(panel);

        return result;
    };

})();


// V80 FINANCIAL RISK EVIDENCE

function renderFinancialRiskV80(financials){

    const health = financials?.financial_health;
    const m = health?.metrics;

    if(!m) return "";

    function num(key){

        const v = m[key];

        if(v===null || v===undefined ||
           v==="" || typeof v==="boolean"){
            return null;
        }

        const n = Number(v);

        return Number.isFinite(n) ? n : null;
    }

    const fmt = n => Number(n).toFixed(2);

    const observations = [];

    function add(title,description,type){

        observations.push({
            title,description,type
        });
    }

    const pat = num("pat_growth");
    const debt = num("debt_growth");
    const income = num("revenue_growth")
        ?? num("income_growth");

    const coverage = num("interest_coverage");
    const fcf = num("free_cash_flow");
    const ocf = num("operating_cash_flow");
    const de = num("calculated_debt_equity");

    if(pat!==null && pat<0){

        add(
            "Profitability contraction",
            "PAT declined by "+fmt(Math.abs(pat))+
            "% compared with the preceding reporting period.",
            "attention"
        );
    }

    if(income!==null && income<0){

        add(
            "Income contraction",
            "Reported income or revenue declined by "+
            fmt(Math.abs(income))+"%.",
            "attention"
        );
    }

    if(debt!==null && pat!==null &&
       debt>0 && pat<0){

        add(
            "Diverging debt and earnings",
            "Borrowings increased by "+fmt(debt)+
            "% while PAT declined by "+
            fmt(Math.abs(pat))+"%.",
            "attention"
        );
    }

    if(coverage!==null && coverage<1){

        add(
            "Interest coverage below 1x",
            "Recorded interest coverage is "+
            fmt(coverage)+
            "x. Review the underlying earnings and interest expense.",
            "attention"
        );
    }

    if(fcf!==null && fcf<0){

        add(
            "Negative free cash flow",
            "Reported or calculated free cash flow is negative. "+
            "Review capital expenditure and operating cash flow.",
            "attention"
        );
    }

    if(ocf!==null && ocf<0){

        add(
            "Negative operating cash flow",
            "Operating cash flow is negative in the reported period.",
            "attention"
        );
    }

    if(de!==null){

        add(
            "Financial leverage",
            "Debt-to-equity ratio: "+fmt(de)+
            "x. Appropriate leverage depends on the industry "+
            "and the company's financing structure.",
            "context"
        );
    }

    const missing = [
        ["interest_coverage","Interest coverage"],
        ["free_cash_flow","Free cash flow"],
        ["roic","ROIC"],
        ["historical_peg","Historical PEG"],
        ["ev_ebitda","EV/EBITDA"]
    ].filter(([key])=>num(key)===null)
     .map(([,label])=>label);

    if(missing.length){

        add(
            "Financial information gaps",
            missing.join(", ")+
            " unavailable. These metrics cannot be assessed "+
            "from the current financial dataset.",
            "missing"
        );
    }

    const attention = observations.filter(
        r=>r.type==="attention"
    ).length;

    return `
        <div class="block iv80-evidence">

            <p class="block-title">
                Financial Risk &amp; Evidence
            </p>

            <div class="iv80-summary">
                <div>
                    <small>Financial observations flagged</small>
                    <strong>${attention}</strong>
                </div>
                <div>
                    <small>Unavailable tracked metrics</small>
                    <strong>${missing.length}/5</strong>
                </div>
            </div>

            ${attention===0?`
                <p class="iv80-neutral">
                    No conditions flagged by the available
                    checks. This does not establish low risk.
                </p>
            `:""}

            ${observations.map(r=>`
                <div class="iv80-row iv80-${r.type}">
                    <span class="iv80-dot"></span>
                    <div>
                        <strong>${escapeHTML(r.title)}</strong>
                        <p>${escapeHTML(r.description)}</p>
                    </div>
                </div>
            `).join("")}

            <small class="iv80-note">
                Observations are based on available financial
                metrics, not independently verified statements.
                Multiple observations may describe related risks.
            </small>

        </div>
    `;
}


function companyFacts52(d,f,model,h){

 const p=f?.company_intelligence?.sections||{};
 const e=f?.business_document_evidence||{};

 function text(...items){
   for(const item of items){

     const v=typeof item==="string"
        ?item
        :item?.summary||item?.text||item?.description;

     if(
       typeof v==="string" &&
       v.trim() &&
       !/^(?:n\/a|none|null|[-]+|information unavailable.*|not available.*)$/i.test(v.trim())
     ){
       return escapeHTML(v.trim());
     }
   }
   return "";
 }

 const about=text(
    p.business_analysis,
    e.business_analysis,
    d.business_description,
    d.company_description
 );

 const row=(k,v)=>v
   ?"<div><dt>"+k+"</dt><dd>"+v+"</dd></div>"
   :"";

 const price=Number(d.price);

 const lot=Number(
    String(d.lot_size).replace(/,/g,"")
 );

 const valid=Number.isSafeInteger(lot)&&lot>0;
 const priced=Number.isFinite(price)&&price>0;

 
const num=x=>typeof x==="number"&&Number.isFinite(x);

const a={...f?.analysis,...f?.financial_health?.metrics};
const v=f?.valuation||{};

const cell=(k,x,u)=>num(x)
  ?row(k,x.toFixed(2)+u):"";



const cats=(
 h?.analytics?.subscription_intelligence||
 h?.subscription_intelligence
)?.categories||{};

const keys=[
 'overall',
 'qib',
 'nii',
 d.sub_ind!=null&&d.categories813?.[2]==null
 ?'ind':'retail'
];

const ist=t=>
 t&&Number.isFinite(Date.parse(t))
 ?' &middot; '+new Date(t).toLocaleString(
 'en-IN',{
 timeZone:'Asia/Kolkata',
 day:'2-digit',
 month:'short',
 hour:'2-digit',
 minute:'2-digit',
 hour12:true
 })+' IST':'';

const demand=keys.map((k,i)=>{

 const x=d['sub_'+k]??cats[k]?.current;
 const ok=num(x)&&x>=0;

 const label=[
  'Overall','QIB','NII',
  k==='ind'?'IND':'Retail'
 ][i];

 return '<div style="min-width:0;background:#172235;border-radius:6px;padding:7px 2px;text-align:center">'+
 '<span style="font-size:11px;color:#bac9dd">'+
 label+'</span>'+
 '<strong style="display:block;font-size:13px;overflow-wrap:anywhere">'+
 (ok?x.toFixed(2)+'x':'&mdash;')+
 '</strong></div>';

}).join('');

const meta=[
 d.subscription_source
 ?'Overall &middot; '+text(d.subscription_source)+
 ist(d.subscription_retrieved_at):'',

 d.categories813
 ?'Categories &middot; InvestorGain'+
 ist(new Date(d.categoryTime813).toISOString()):''

].filter(Boolean).join('<br>');
const trends=keys.some(
 k=>cats[k]?.snapshot_count>1 &&
 validBid(cats[k]?.current)
)
 ? '<details style="margin:6px 0;max-width:100%;overflow:auto">'+
 '<summary style="cursor:pointer;padding:6px 0">'+
 'Subscription trends</summary>'+
 renderSubscriptionIntelligence(h,d).replace(
 '<p class="block-title">Subscription Intelligence</p>',
 ''
 )+'</details>'
 :'';
const fin=
 cell("Revenue growth",a.revenue_growth,"%")+
 cell("Profit after tax growth",a.pat_growth,"%")+
 cell("Post-issue P/E",v.pe_post_issue,"x")+
 cell("Debt to equity",v.debt_equity??a.calculated_debt_equity,"x");

const group=(k,x)=>x
 ?"<h3>"+k+"</h3><dl>"+x+"</dl>":"";

const story=(k,x)=>x
 ?"<section><h3>"+k+"</h3><p>"+x+"</p></section>":"";

let names=text(p.promoters)
 .replace(/^Promoters:\s*/i,"");

if(/Holding \(post-issue\)/i.test(names))
 names=names.split(/\s+The promoters of the company are /i)[0];


const notes=[...model.guard,...model.risks]
 .filter(x=>!/^no category breakdown$/i.test(
 String(x).trim()
 ));
return '<div class="facts52">'+
'<h3>Offer details</h3><dl>'+

 row(
   "Price per share",
   priced?money(price):""
 )+

 row(
   "Shares per lot",
   valid?lot.toLocaleString("en-IN"):""
 )+

 row(
   "Cost of one lot",
   valid&&priced?money(price*lot):""
 )+

 row(
   "Total offer size",
   text(d.ipo_size)
 )+

 [
   ["Applications open",d.open_date],
   ["Applications close",d.close_date],
   ["Share allotment",d.allotment_date],
   ["Stock exchange listing",d.listing_date]
 ]
 .map(([k,v])=>row(k,v?formatIPODate(v):""))
 .join("")+

 
'</dl>'+



'<h3>Subscription Intelligence</h3>'+
'<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">'+
demand+'</div>'+

(meta?
'<small style="display:block;margin-top:5px;font-size:11px;line-height:1.5">'+
meta+'</small>':'')+

trends+
group("Financials "+text(f?.latest_annual_period),fin)+
 (notes.length ?
 '<p class="review58"><b>Review</b> &middot; '+escapeHTML(notes.join(" / "))+'</p>':"")+


'<div class="stories54">'+

story("What the company does",about)+

story("Promoters and ownership",names)+

story("Use of funds",text(p.ipo_objectives))+

'</div></div>'
;
}



/* IPO QUANT V61 - RESEARCH EVIDENCE ENGINE */

function quant61Analyse(fin) {

    const fields = [
        'revenue','pat','ebitda',
        'net_worth','borrowings','eps'
    ];

    function numeric(value) {

        if (typeof value === 'number') {
            return Number.isFinite(value)
                ? value : null;
        }

        if (
            typeof value !== 'string' ||
            !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim())
        ) return null;

        const n = Number(value);

        return Number.isFinite(n) ? n : null;
    }

    function ratio(a,b,scale) {

        if (a === null || b === null || b <= 0)
            return null;

        const n = a / b * scale;

        return Number.isFinite(n) ? n : null;
    }

    const source = (
        fin &&
        fin.available === true &&
        Array.isArray(fin.financials)
    ) ? fin.financials : [];

    const rows = source.filter(r =>
        r &&
        typeof r === 'object' &&
        !Array.isArray(r)
    ).map(r => {

        const row = {
            period: String(
                r.period ?? 'Unavailable'
            )
        };

        fields.forEach(k => {
            row[k] = numeric(r[k]);
        });

        row.pat_margin = ratio(
            row.pat,row.revenue,100
        );

        row.ebitda_margin = ratio(
            row.ebitda,row.revenue,100
        );

        row.debt_equity = (
            row.borrowings !== null &&
            row.borrowings >= 0
        ) ? ratio(
            row.borrowings,row.net_worth,1
        ) : null;

        return row;
    });

    const present = rows.reduce(
        (sum,r) => sum + fields.filter(
            k => r[k] !== null
        ).length,0
    );

    const total = rows.length * fields.length;

    return {
        rows,
        present,
        total,
        coverage: total
            ? Math.round(present / total * 100)
            : null
    };
}


function quant61Panel(fin,history) {

    const a = quant61Analyse(fin);

    const sub =
        history?.analytics?.subscription_intelligence ||
        history?.subscription_intelligence;

    const subPresent = Boolean(
        sub &&
        typeof sub === 'object' &&
        Object.keys(sub).length
    );

    const fmt = (n,suffix='') => (
        n === null
            ? '&mdash;'
            : new Intl.NumberFormat(
                'en-IN',
                {maximumFractionDigits:2}
            ).format(n) + suffix
    );

    const table = a.rows.length ? `
        <div class="financial-table-wrap">
            <table class="financial-table">
                <thead>
                    <tr>
                        <th>Period</th>
                        <th>PAT margin</th>
                        <th>EBITDA margin</th>
                        <th>Debt / net worth</th>
                    </tr>
                </thead>
                <tbody>
                    ${a.rows.map(r => `
                        <tr>
                            <td>${escapeHTML(r.period)}</td>
                            <td>${fmt(r.pat_margin,'%')}</td>
                            <td>${fmt(r.ebitda_margin,'%')}</td>
                            <td>${fmt(r.debt_equity,'x')}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>

        
    ` : `
        <p>Financial statements unavailable.
           No ratios estimated.</p>
    `;

    return `
        <section class="quant61-evidence">

            <div class="quant61-heading">
                Research evidence
                <small>V61</small>
            </div>

            <div class="quant61-metrics">

                <div>
                    <small>Financial field coverage</small>

                    <strong>
                        ${a.coverage === null
                            ? 'Unavailable'
                            : a.coverage + '%'}
                    </strong>

                    <span>
                        ${a.present} / ${a.total}
                        fields in returned periods
                    </span>
                </div>

                <div>
                    <small>Subscription analytics</small>

                    <strong>
                        ${subPresent
                            ? 'Returned'
                            : 'Unavailable'}
                    </strong>

                    <span>
                        Presence is not source verification
                    </span>
                </div>

            </div>

            ${table}

            <p class="quant61-note">
                Coverage is not accuracy, confidence or
                probability of listing gain. Ratios use
                same-period reported values; missing
                values and non-positive denominators
                are not estimated. CSV amounts use the
                original provider units.
            </p>

        </section>
    `;
}

function renderQuantResearch61(fin,history) {

    const original = renderFinancialIntelligence(fin);
    const panel = quant61Panel(fin,history);

    return /<\/div>\s*$/.test(original)
        ? original.replace(
            /<\/div>\s*$/,
            () => panel + '</div>'
        )
        : original + panel;
}

