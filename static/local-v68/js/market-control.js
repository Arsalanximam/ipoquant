
(function () {

    let busy = false;
    let requesting = false;
    let previousFinish = null;

    function ist(value) {
        if (!value) return "--";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "--";

        return date.toLocaleTimeString("en-IN", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false
        }) + " IST";
    }

    function init() {

        if (document.getElementById("iv10MarketControl")) return;

        const target = document.querySelector(".section-head");

        if (!target) return;

        const panel = document.createElement("section");

        panel.id = "iv10MarketControl";

        panel.innerHTML = `
            <div class="iv10-control-main">
                <span id="iv10RefreshState">Connecting...</span>
                <span id="iv10RefreshDetails"></span>
                <span id="iv10NextRefresh"></span>
                <button type="button" id="iv10RefreshButton">
                    Refresh market
                </button>
            </div>
            <div id="iv10ProgressTrack" hidden>
                <div id="iv10ProgressBar"></div>
            </div>
            <div id="iv10RefreshMessage" role="status"></div>
        `;

        target.after(panel);

        const get = id => document.getElementById(id);

        const button = get("iv10RefreshButton");

        async function poll() {

            if (busy) return;

            busy = true;

            try {

                const response = await fetch(
                    "/api/market/refresh-status",
                    {cache: "no-store"}
                );

                if (!response.ok) {
                    throw new Error("Status unavailable");
                }

                const data = await response.json();

                const running = data.state === "running";

                panel.dataset.state = data.state;

                button.disabled =
                    running || requesting ||
                    !data.scheduler_running;

                button.textContent = running
                    ? "Refreshing..."
                    : "Refresh market";

                const labels = {
                    running: "REFRESHING",
                    completed: "REFRESH COMPLETE",
                    partial: "PARTIAL REFRESH",
                    failed: "REFRESH FAILED",
                    waiting: "WAITING"
                };

                get("iv10RefreshState").textContent =
                    data.scheduler_running
                    ? labels[data.state] || "UNKNOWN"
                    : "SCHEDULER DISABLED";

                get("iv10RefreshDetails").textContent =
                    running
                    ? data.total
                        ? data.processed + "/" + data.total + " IPOs"
                        : "Discovering IPOs..."
                    : data.finished_at
                        ? data.saved + "/" + data.total +
                          " saved | " +
                          ist(data.finished_at)
                        : "Waiting for first refresh";

                get("iv10NextRefresh").textContent =
                    "Next: " + ist(data.next_refresh);

                const progress = data.total
                    ? Math.min(100,
                        data.processed / data.total * 100)
                    : 0;

                get("iv10ProgressTrack").hidden = !running;

                get("iv10ProgressBar").style.width =
                    progress + "%";

                if (running) {
                    get("iv10RefreshMessage").textContent =
                        data.current_company || "Fetching market table...";
                } else if (data.error) {
                    get("iv10RefreshMessage").textContent = data.error;
                } else {
                    get("iv10RefreshMessage").textContent = "";
                }

                if (
                    previousFinish !== null &&
                    data.finished_at &&
                    previousFinish !== data.finished_at &&
                    data.saved > 0
                ) {
                    get("iv10RefreshMessage").textContent =
                        "New snapshots available. Reload market view.";
                }

                previousFinish = data.finished_at || previousFinish;

            } catch (error) {

                panel.dataset.state = "offline";

                get("iv10RefreshState").textContent =
                    "STATUS UNAVAILABLE";

                button.disabled = true;

            } finally {
                busy = false;
            }
        }

        button.addEventListener("click", async () => {

            if (requesting) return;

            requesting = true;
            button.disabled = true;

            try {

                const response = await fetch(
                    "/api/market/refresh",
                    {method: "POST"}
                );

                if (!response.ok) {
                    throw new Error("Refresh request failed");
                }

                const result = await response.json();

                get("iv10RefreshMessage").textContent =
                    result.reason || "Request received";

            } catch (error) {

                get("iv10RefreshMessage").textContent =
                    error.message;

            } finally {

                requesting = false;
                await poll();
            }
        });

        poll();

        setInterval(() => {
            if (!document.hidden) poll();
        }, 5000);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();
