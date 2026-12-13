
(function () {
    "use strict";

    const types = [
        ["open_date", "Opening", "#45d6a5"],
        ["close_date", "Closing", "#f87171"],
        ["allotment_date", "Allotment", "#e8c477"],
        ["listing_date", "Listing", "#7daaff"]
    ];

    let events = [];
    let month = new Date();
    month.setDate(1);

    let selected = dateKey(new Date());
    let filter = "all";
    let busy = false;

    function dateKey(date) {
        return [
            date.getFullYear(),
            String(date.getMonth()+1).padStart(2,"0"),
            String(date.getDate()).padStart(2,"0")
        ].join("-");
    }

    function parseDate(value) {
        if (!value) return null;

        const text = String(value).trim();
        const iso = text.match(
            /^(\d{4})-(\d{2})-(\d{2})(?:$|T|\s)/
        );

        if (iso) {
            const d = new Date(
                Number(iso[1]),
                Number(iso[2])-1,
                Number(iso[3])
            );

            return dateKey(d) === iso[1]+"-"+iso[2]+"-"+iso[3]
                ? dateKey(d) : null;
        }

        const named = text.match(
            /^(\d{1,2})[\s-]+([A-Za-z]{3,9})[\s,-]+(\d{4})$/
        );

        if (!named) return null;

        const names = [
            "jan","feb","mar","apr","may","jun",
            "jul","aug","sep","oct","nov","dec"
        ];

        const m = names.indexOf(
            named[2].slice(0,3).toLowerCase()
        );

        if (m < 0) return null;

        const d = new Date(
            Number(named[3]), m, Number(named[1])
        );

        return d.getMonth() === m &&
            d.getDate() === Number(named[1])
            ? dateKey(d) : null;
    }

    function esc(value) {
        return String(value ?? "").replace(
            /[&<>"']/g,
            c => ({
                "&":"&amp;", "<":"&lt;", ">":"&gt;",
                '"':"&quot;", "'":"&#39;"
            })[c]
        );
    }


    function indiaToday(){

        const parts = new Intl.DateTimeFormat(
            "en-GB",{
                timeZone:"Asia/Kolkata",
                year:"numeric",
                month:"2-digit",
                day:"2-digit"
            }
        ).formatToParts(new Date());

        const p = Object.fromEntries(
            parts.map(x=>[x.type,x.value])
        );

        return p.year+"-"+p.month+"-"+p.day;
    }

    function eventCountdown(date){

        const target = Date.parse(date+"T00:00:00Z");

        const today = Date.parse(
            indiaToday()+"T00:00:00Z"
        );

        const days = Math.round(
            (target-today)/86400000
        );

        if(!Number.isFinite(days)) return "";
        if(days===0) return "Scheduled today";
        if(days===1) return "Tomorrow";
        if(days>1) return "In "+days+" days";

        return "Scheduled date passed";
    }


    function filteredEvents() {
        return events.filter(e =>
            filter === "all" || e.type === filter
        );
    }

    function render() {
        const root = document.getElementById("iv33Calendar");
        if (!root) return;

        root.querySelector("#iv33Month").textContent =
            month.toLocaleDateString("en-IN", {
                month:"long", year:"numeric"
            });

        const grid = root.querySelector("#iv33Days");
        grid.replaceChildren();

        ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]
            .forEach(day => {
                const label = document.createElement("div");
                label.className = "iv33-weekday";
                label.textContent = day;
                grid.append(label);
            });

        const offset = (month.getDay()+6)%7;

        for (let i=0; i<offset; i++) {
            grid.append(document.createElement("div"));
        }

        const count = new Date(
            month.getFullYear(), month.getMonth()+1, 0
        ).getDate();

        const visible = filteredEvents();

        for (let day=1; day<=count; day++) {
            const key = dateKey(new Date(
                month.getFullYear(), month.getMonth(), day
            ));

            const matches = visible.filter(e => e.date === key);
            const button = document.createElement("button");

            button.type = "button";
            button.className = "iv33-day";
            button.classList.toggle("selected", key === selected);
            button.classList.toggle(
                "today", key === indiaToday()
            );

            button.setAttribute(
                "aria-label", key + ", " + matches.length + " events"
            );

            button.innerHTML = `
                <strong>${day}</strong>
                <div class="iv33-dots">
                    ${matches.slice(0,6).map(e =>
                        `<i style="background:${e.color}"></i>`
                    ).join("")}
                </div>
                <small>${matches.length
                    ? matches.length + " events" : ""}</small>
            `;

            button.onclick = () => {
                selected = key;
                render();
            };

            grid.append(button);
        }

        root.querySelector("#iv33Selected").textContent =
            "Events on " + selected;

        root.querySelector("#iv33Events").innerHTML =
            visible.filter(e => e.date === selected)
                .map(event => `
                    <div class="iv33-event">
                        <i style="background:${event.color}"></i>
                        <div>
                            <button
                                type="button"
                                class="iq-calendar-company"
                                data-iq-company="${esc(event.company)}">
                                ${esc(event.company)}
                            </button>
                            <small>${esc(event.type)}</small>
                            <small class="iq-event-countdown">
                                ${esc(eventCountdown(event.date))}
                            </small>
                        </div>
                        <span>${esc(event.date)}</span>
                    </div>
                `).join("") ||
                "<p>No scheduled events for this date.</p>";

        const today = indiaToday();

        root.querySelector("#iv33Upcoming").innerHTML =
            visible.filter(e => e.date >= today)
                .sort((a,b) => a.date.localeCompare(b.date))
                .slice(0,15)
                .map(event => `
                    <div class="iv33-event">
                        <i style="background:${event.color}"></i>
                        <div>
                            <button
                                type="button"
                                class="iq-calendar-company"
                                data-iq-company="${esc(event.company)}">
                                ${esc(event.company)}
                            </button>
                            <small>${esc(event.type)}</small>
                            <small class="iq-event-countdown">
                                ${esc(eventCountdown(event.date))}
                            </small>
                        </div>
                        <span>${esc(event.date)}</span>
                    </div>
                `).join("") ||
                "<p>No upcoming events available.</p>";
    }

    async function load() {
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
                throw new Error("Invalid market response");
            }

            const next = [];
            const seen = new Set();
            let skipped = 0;

            rows.forEach(row => {
                types.forEach(([field,type,color]) => {
                    const date = parseDate(row[field]);

                    if (!date) {
                        if (row[field]) skipped++;
                        return;
                    }

                    const key = [
                        row.company, type, date
                    ].join("|");

                    if (seen.has(key)) return;
                    seen.add(key);

                    next.push({
                        company:row.company,
                        type, color, date
                    });
                });
            });

            events = next;

            document.getElementById("iv33Status").textContent =
                events.length + " scheduled events | " +
                rows.length + " tracked IPOs" +
                (skipped ? " | " + skipped +
                    " unrecognized dates" : "");

            render();

        } catch (error) {
            document.getElementById("iv33Status").textContent =
                "Sync delayed - retained previous schedule";
        } finally {
            clearTimeout(timeout);
            busy = false;
        }
    }

    function start() {
        if (document.getElementById("iv33Calendar")) return;

        const wrap = document.querySelector(".wrap");
        const nav = document.getElementById("iv7MainNavigation");

        if (!wrap || !nav) {
            console.warn("Calendar workspace anchors missing");
            return;
        }

        const root = document.createElement("section");

        root.id = "iv33Calendar";
        root.className = "card iv33-calendar";
        root.dataset.iv8Workspace = "calendar";
        root.classList.add("iv8-workspace-hidden");

        root.innerHTML = `
            <div class="iv33-header">
                <div>
                    <h2>IPO Calendar</h2>
                    <small id="iv33Status">Loading schedule</small>
                </div>
                <select id="iv33Filter">
                    <option value="all">All events</option>
                    ${types.map(([,type]) =>
                        `<option>${type}</option>`
                    ).join("")}
                </select>
            </div>

            <div class="iv33-legend">
                ${types.map(([,type,color]) =>
                    `<span><i style="background:${color}"></i>
                        ${type}</span>`
                ).join("")}
            </div>

            <div class="iv33-layout">
                <div>
                    <div class="iv33-month-nav">
                        <button id="iv33Prev">Previous</button>
                        <strong id="iv33Month"></strong>
                        <button id="iv33Next">Next</button>
                        <button id="iv33Today">Today</button>
                    </div>

                    <div id="iv33Days"></div>

                    <h3 id="iv33Selected"></h3>
                    <div id="iv33Events"></div>
                </div>

                <aside>
                    <h3>Upcoming Schedule</h3>
                    <div id="iv33Upcoming"></div>
                </aside>
            </div>
        `;

        const footer = wrap.querySelector(".developed-by");

        if (footer && footer.parentElement === wrap) {
            wrap.insertBefore(root, footer);
        } else {
            nav.after(root);
        }

        const button = nav.querySelector(
            'button[data-tab="calendar"]'
        );

        if (button) {
            button.onclick = () => {
                window.IPOVerdictWorkspace?.navigate("calendar");
                load();
            };
        }

        root.addEventListener("click",event=>{

            const button = event.target.closest(
                "[data-iq-company]"
            );

            if(!button) return;

            if(window.IPOQuantOpenCompany){

                window.IPOQuantOpenCompany(
                    button.dataset.iqCompany
                );

            }else{

                window.IPOVerdictWorkspace?.navigate(
                    "market"
                );
            }
        });

        root.querySelector("#iv33Prev").onclick = () => {
            month.setMonth(month.getMonth()-1);
            render();
        };

        root.querySelector("#iv33Next").onclick = () => {
            month.setMonth(month.getMonth()+1);
            render();
        };

        root.querySelector("#iv33Today").onclick = () => {
            month = new Date();
            selected = dateKey(month);
            month.setDate(1);
            render();
        };

        root.querySelector("#iv33Filter").onchange = e => {
            filter = e.target.value;
            render();
        };

        render();
        window.IPOVerdictWorkspace?.refresh?.();
        load();

        setInterval(load, 60000);

        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) load();
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }
})();
