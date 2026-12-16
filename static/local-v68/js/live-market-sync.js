
(function () {
    "use strict";

    const INTERVAL = 60000;

    let busy = false;
    let lastSignature = null;
    let lastCheck = 0;
    let failures = 0;

    const state = {
        lastChecked: null,
        lastChanged: null,
        status: "waiting",
        failures: 0
    };

    window.IPOVerdictLiveSync = state;

    function signature(rows) {

        return JSON.stringify(
            rows.map(row => [
                row.company,
                row.status,
                row.price,
                row.gmp_value,
                row.gmp_pct,
                row.gmp_rating_flames,
                row.sub_overall,
                row.sub_qib,
                row.sub_nii,
                row.sub_ind, row.sub_retail,
                row.open_date,
                row.close_date,
                row.fetched_at
            ]).sort((a,b) =>
                String(a[0]).localeCompare(String(b[0]))
            )
        );
    }

    function marketVisible() {

        const table = document.getElementById(
            "currentGmpTableView"
        );

        const card = table?.closest(".card");

        if (!card) return false;

        if (card.closest(".iv8-workspace-hidden"))
            return false;

        return card.getClientRects().length > 0;
    }

    async function check() {

        if (busy || document.hidden) return;

        if (!marketVisible()) return;

        if (Date.now() - lastCheck < 15000) return;

        busy = true;
        lastCheck = Date.now();

        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(), 20000
        );

        try {

            const response = await window.IPOVerdictSharedMarket.request(controller.signal);

            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }

            const data = await response.json();

            const rows = Array.isArray(data)
                ? data
                : data.ipos || data.data;

            if (!Array.isArray(rows) || !rows.length) {
                throw new Error("Invalid market response");
            }

            const current = signature(rows);

            state.lastChecked = new Date().toISOString();
            state.status = "connected";

            failures = 0;
            state.failures = 0;

            if (lastSignature === null) {

                lastSignature = current;
                return;
            }

            if (current === lastSignature) return;

            state.lastChanged = new Date().toISOString();

            if (!marketVisible()) return;

            if (typeof window.loadDashboard === "function") {

                await window.loadDashboard();

                lastSignature = current;
                state.status = "updated";

                console.info(
                    "IPO Quant: Market data synchronized"
                );

            } else {

                state.status = "refresh-handler-unavailable";

                console.warn(
                    "Market changed, but dashboard refresh handler is unavailable"
                );
            }

        } catch (error) {

            failures++;

            state.failures = failures;
            state.status = "connection-error";

            console.warn(
                "IPO Quant sync:", error.message
            );

        } finally {

            clearTimeout(timeout);
            busy = false;
        }
    }

    function start() {

        setTimeout(check, 5000);

        setInterval(check, INTERVAL);

        document.addEventListener(
            "visibilitychange",
            () => {
                if (!document.hidden) check();
            }
        );

        window.addEventListener("online", check);
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded", start
        );
    } else {
        start();
    }

})();
