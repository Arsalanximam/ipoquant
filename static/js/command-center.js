
(function () {
    "use strict";

    const workspaces = [
        ["market", "Market Overview"],
        ["analytics", "Market Analytics"],
        ["comparison", "Company Comparison"],
        ["historical", "Historical Intelligence"],
        ["research", "Research Workspace"],
        ["calendar", "IPO Calendar"]
    ];

    let companies = [];
    let previous = null;
    let events = [];

    try{

        const saved = JSON.parse(
            localStorage.getItem(
                "ipoquantActivityHistory"
            )||"[]"
        );

        if(Array.isArray(saved)){

            events = saved.filter(e=>
                e &&
                typeof e.company==="string" &&
                typeof e.message==="string" &&
                typeof e.time==="string"
            ).slice(0,100);
        }

    }catch(e){}

    function saveActivity(){

        try{

            localStorage.setItem(
                "ipoquantActivityHistory",
                JSON.stringify(events.slice(0,100))
            );

        }catch(e){}
    }
    let busy = false;
    let selected = 0;
    let actions = [];

    const esc = value => String(value ?? "").replace(
        /[&<>"']/g,
        c => ({
            "&":"&amp;", "<":"&lt;", ">":"&gt;",
            '"':"&quot;", "'":"&#39;"
        })[c]
    );

    function navigate(name) {
        window.IPOVerdictWorkspace?.navigate(name);
        closePalette();
    }

    function openCompany(name) {

        window.IPOQuantRememberSearch?.(name);
        navigate("market");

        const search = Array.from(
            document.querySelectorAll("input")
        ).find(input =>
            /search.*ipo|search.*company/i.test(
                input.placeholder || ""
            ) &&
            input.id !== "iv31Query" &&
            input.id !== "iv30Search"
        );

        if (!search) {
            navigate("analytics");
            return;
        }

        search.value = name;

        search.dispatchEvent(
            new Event("input", {bubbles:true})
        );

        search.focus();
    }

    window.IPOQuantOpenCompany = openCompany;

    function closePalette() {
        const root = document.getElementById("iv31Palette");
        if (root?.open) root.close();
    }

    function openPalette() {
        const root = document.getElementById("iv31Palette");

        if (!root.open) root.showModal();

        const input = document.getElementById("iv31Query");
        input.value = "";
        selected = 0;
        renderCommands();
        input.focus();
    }

    function renderCommands() {
        const query = document.getElementById("iv31Query")
            .value.trim().toLowerCase();

        actions = workspaces.map(([id, label], index) => ({
            label,
            hint: "Alt + " + (index + 1),
            run: () => navigate(id)
        }));

        if (query) {
            actions = actions.concat(
                companies.map(row => ({
                    label: row.company,
                    hint: "Company",
                    run: () => openCompany(row.company)
                }))
            );
        }

        if(!query){

            const recent =
                window.IPOQuantRecentSearches?.()||[];

            actions = actions.concat(
                recent
                    .filter(name=>companies.some(
                        row=>row.company===name
                    ))
                    .map(name=>({
                        label:name,
                        hint:"Recent search",
                        run:()=>openCompany(name)
                    }))
            );
        }

        actions = actions.map(action=>({

            ...action,

            score:!query
                ? 1
                : window.IPOQuantSearchScore
                    ? window.IPOQuantSearchScore(
                        action.label,query
                    )
                    : Number(
                        action.label.toLowerCase()
                            .includes(query)
                    )

        })).filter(action=>action.score>0)
            .sort((a,b)=>b.score-a.score)
            .slice(0,12);

        selected = Math.min(
            selected,
            Math.max(0, actions.length - 1)
        );

        const list = document.getElementById("iv31Commands");

        list.innerHTML = actions.map((action, index) => `
            <button type="button"
                class="iv31-command ${index === selected
                    ? "selected" : ""}"
                data-index="${index}">
                <span>${esc(action.label)}</span>
                <small>${esc(action.hint)}</small>
            </button>
        `).join("") || "<p>No matching results</p>";

        list.querySelectorAll("button").forEach(button => {
            button.onclick = () =>
                actions[Number(button.dataset.index)]?.run();
        });

        list.querySelector(".selected")
            ?.scrollIntoView({block:"nearest"});
    }

    function renderEvents() {
        const list = document.getElementById("iv31Events");

        if (!list) return;

        list.innerHTML = events.slice(0, 30).map(event => `
            <div class="iv31-event">
                <strong>${esc(event.company)}</strong>
                <p>${esc(event.message)}</p>
                <small>${esc(event.time)}</small>
            </div>
        `).join("") || `
            <p>No recorded market changes available.</p>
        `;

        document.getElementById("iv31Count").textContent =
            events.length;
    }

    function addEvent(company, message) {
        events.unshift({
            company,
            message,
            time: new Date().toLocaleString("en-IN",{
                timeZone:"Asia/Kolkata"
            })+" IST"
        });

        events = events.slice(0, 100);

        saveActivity();
    }

    async function sync() {
        if (busy || document.hidden) return;

        busy = true;

        const controller = new AbortController();
        const timeout = setTimeout(
            () => controller.abort(), 12000
        );

        try {
            const response = await window.IPOVerdictSharedMarket.request(controller.signal);

            if (!response.ok) throw new Error("API unavailable");

            const rows = await response.json();

            if (!Array.isArray(rows)) {
                throw new Error("Invalid response");
            }

            companies = rows;

            const key = row =>
                String(row.company).trim().toLowerCase();

            const current = new Map(
                rows.map(row => [key(row), row])
            );

            if (previous) {
                for (const [id, row] of current) {
                    const old = previous.get(id);

                    if (!old) {
                        addEvent(row.company,
                            "New company in current market");
                        continue;
                    }

                    for (const [field, label] of [
                        ["gmp_value", "GMP"],
                        ["sub_overall", "Subscription"],
                        ["status", "Status"],
                        ["price", "Issue price"]
                    ]) {
                        if (old[field] != null &&
                            row[field] != null &&
                            old[field] !== row[field]) {

                            addEvent(row.company,
                                label + ": " + old[field] +
                                " -> " + row[field]);
                        }
                    }
                }
            }

            previous = current;

            renderEvents();

            const syncLabel =
                document.getElementById("iv31Sync");

            syncLabel.textContent =
                "Checked " + new Date().toLocaleTimeString(
                    "en-IN", {
                        hour:"2-digit",
                        minute:"2-digit"
                    }
                );

            syncLabel.title =
                "Local API checked successfully. " +
                "External provider freshness may differ.";

        } catch (error) {
            document.getElementById("iv31Sync")
                .textContent = "Sync delayed";
        } finally {
            clearTimeout(timeout);
            busy = false;
        }
    }

    function start() {
        if (document.getElementById("iv31Palette")) return;

        const root = document.createElement("div");

        root.innerHTML = `
            <div class="iv31-launcher">
                <span id="iv31Sync">Checking data</span>
                <button id="iv31Open" type="button"
                    title="Open command palette">
                    Search <kbd>Ctrl K</kbd>
                </button>
                <button id="iv31Bell" type="button"
                    title="Market activity">
                    Activity <span id="iv31Count">0</span>
                </button>
            </div>

            <dialog id="iv31Palette" class="iv31-dialog">
                <div class="iv31-search">
                    <input id="iv31Query"
                        placeholder="Search companies or commands..."
                        aria-label="Search commands">
                    <button id="iv31Close" type="button">
                        Esc
                    </button>
                </div>
                <div id="iv31Commands"></div>
                <footer>
                    Arrow keys to navigate |
                    Enter to select | Esc to close
                </footer>
            </dialog>

            <dialog id="iv31Notifications"
                class="iv31-dialog">
                <div class="iv31-notification-head">
                    <h2>Market Activity</h2>
                    <button id="iv31Clear" type="button">
                        Clear
                    </button>
                    <button id="iv31Dismiss" type="button">
                        Close
                    </button>
                </div>
                <div id="iv31Events"></div>
            </dialog>
        `;

        document.body.appendChild(root);

        document.getElementById("iv31Open").onclick =
            openPalette;

        document.getElementById("iv31Close").onclick =
            closePalette;

        document.getElementById("iv31Bell").onclick = () =>
            document.getElementById("iv31Notifications")
                .showModal();

        document.getElementById("iv31Dismiss").onclick = () =>
            document.getElementById("iv31Notifications")
                .close();

        document.getElementById("iv31Clear").onclick = () => {
            events = [];
            saveActivity();
            renderEvents();
        };

        const input = document.getElementById("iv31Query");

        input.addEventListener("input", () => {
            selected = 0;
            renderCommands();
        });

        input.addEventListener("keydown", event => {
            if (event.key === "ArrowDown") {
                event.preventDefault();
                selected = Math.min(
                    selected + 1,
                    Math.max(0,actions.length - 1)
                );
                renderCommands();
            }

            if (event.key === "ArrowUp") {
                event.preventDefault();
                selected = Math.max(0, selected - 1);
                renderCommands();
            }

            if(event.key==="Home"){

                event.preventDefault();
                selected = 0;
                renderCommands();
            }

            if(event.key==="End"){

                event.preventDefault();
                selected = Math.max(
                    0,actions.length-1
                );
                renderCommands();
            }

            if (event.key === "Enter") {
                event.preventDefault();
                actions[selected]?.run();
            }
        });

        document.addEventListener("keydown", event => {
            if ((event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === "k") {

                event.preventDefault();
                openPalette();
            }

            if (event.altKey &&
                /^[1-6]$/.test(event.key)) {

                event.preventDefault();
                navigate(workspaces[Number(event.key)-1][0]);
            }
        });

        renderEvents();
        sync();

        setInterval(sync, 60000);

        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) sync();
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }

})();
