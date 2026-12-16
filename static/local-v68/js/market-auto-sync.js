
(function () {
    "use strict";

    if (window.IV44AutoSync) return;

    let running = false;
    let lastAttempt = 0;
    let lastSuccess = 0;
    let failures = 0;

    const interval = 60000;

    function marketVisible() {

        if (document.hidden) return false;

        const result = document.getElementById("resultBox");

        if (result && result.getClientRects().length) {
            return false;
        }

        const table = document.getElementById(
            "currentGmpTableView"
        );

        const grid = document.getElementById(
            "currentGmpGrid"
        );

        return [table, grid].some(element =>
            element &&
            element.getClientRects().length > 0 &&
            getComputedStyle(element).visibility !== "hidden"
        );
    }

    async function sync() {

        if (running || !marketVisible()) return;

        const now = Date.now();

        const delay = Math.min(
            interval * Math.pow(2, failures),
            300000
        );

        if (now - lastAttempt < delay) return;

        if (typeof loadDashboard !== "function") return;

        running = true;
        lastAttempt = now;

        try {

            await loadDashboard();

            lastSuccess = Date.now();
            failures = 0;

        } catch (error) {

            failures++;

            console.warn(
                "IPO Quant: Market synchronization delayed",
                error
            );

        } finally {

            running = false;

        }
    }

    function start() {

        setInterval(sync, 60000);

        document.addEventListener(
            "visibilitychange",
            () => {
                if (!document.hidden) sync();
            }
        );

        window.addEventListener("online", sync);
    }

    window.IV44AutoSync = {

        status: () => ({
            running,
            lastAttempt: lastAttempt
                ? new Date(lastAttempt).toISOString()
                : null,
            lastCompleted: lastSuccess
                ? new Date(lastSuccess).toISOString()
                : null,
            failures,
            marketVisible: marketVisible()
        }),

        refresh: sync
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }

})();
