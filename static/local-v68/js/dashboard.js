function formatFreshnessAge(seconds){

  const totalMinutes = Math.max(0, Math.floor(Number(seconds || 0) / 60));

  if(totalMinutes < 60){
    return `${totalMinutes}m`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return minutes
    ? `${hours}h ${minutes}m`
    : `${hours}h`;
}


function formatFetchedTime(value){

  if(!value){
    return "—";
  }

  const date = new Date(value);

  if(Number.isNaN(date.getTime())){
    return String(value);
  }

  return date.toLocaleString("en-IN",{
    day:"2-digit",
    month:"short",
    hour:"numeric",
    minute:"2-digit"
  });
}


function updateCacheFreshness(cache){

  const el = document.getElementById("cacheFreshness");

  if(!el){
    return;
  }

  if(!cache || !cache.latest_fetched_at){
    el.className = "cache-freshness stale";
    el.innerHTML = `
      <span class="cache-freshness-dot"></span>
      <span>Data freshness unavailable</span>
    `;
    return;
  }

  const age = formatFreshnessAge(cache.age_seconds);
  const fetched = formatFetchedTime(cache.latest_fetched_at);
  const stale = Boolean(cache.is_stale);

  el.className = `cache-freshness ${stale ? "stale" : "fresh"}`;
  el.innerHTML = `
    <span class="cache-freshness-dot"></span>
    <span>${stale ? "Data is stale" : "Data is fresh"}: ${age} ago · last fetched ${escapeHTML(fetched)}</span>
  `;
}


async function loadDashboard(){

  try{

    const response =
      await fetch("/api/dashboard");

    if(!response.ok){

      throw new Error(
        `Dashboard returned ${response.status}`
      );

    }

    const data =
      await response.json();

    let items =
      Array.isArray(data.ipos)
        ? data.ipos
        : [];

    // Always derive the visible status from the IPO dates.
    // This prevents an old snapshot status from making the dashboard
    // disagree with the actual calendar.
    items = items.map(item => ({
      ...item,
      status: getCurrentIPOStatus(item)
    }));

    trackedIPOs = items.filter(item =>
      item && String(item.company || "").trim()
    );

    // Keep a separate search source so autocomplete can show every
    // tracked IPO, including closed/listed ones, without changing the
    // dashboard statistics or cards.
    searchIPOs = [...trackedIPOs];

    // ---------------------------------------------------
    // GMP DATA
    // ---------------------------------------------------

    const gmpItems =
      items.filter(item =>
        item.gmp_value !== null &&
        item.gmp_value !== undefined &&
        Number.isFinite(
          Number(item.gmp_value)
        )
      );

    const currentGmpItems =
      dedupeCurrentGmpItems(gmpItems).filter(isCurrentOffer83);

    const leaders =
      [...currentGmpItems]
        .sort(
          (a,b) =>
            Number(b.gmp_value) -
            Number(a.gmp_value)
        )
        .slice(0,5);


    // ---------------------------------------------------
    // LOWEST GMP
    // ---------------------------------------------------

    const losers =
      [...currentGmpItems]
        .sort(
          (a,b) =>
            Number(a.gmp_value) -
            Number(b.gmp_value)
        )
        .slice(0,5);


    renderIPOList(
      leaders,
      leadersBox
    );

    renderIPOList(
      losers,
      losersBox
    );


    // ---------------------------------------------------
    // RECENT ACTIVITY
    // ---------------------------------------------------

    // Current IPO GMP should show all currently announced/upcoming/open IPOs,
    // while automatically removing IPOs once their listing date has arrived.
    // The IPO endpoint can contain newly announced issues that are not yet
    // present in the dashboard snapshot, so merge both sources here.
    renderRecent(searchIPOs);

    // Supplement the dashboard list in the background.
    (async () => {
      try {
        const ipoResponse = await fetch("/api/ipos");

        if(ipoResponse.ok){
          const ipoData = await ipoResponse.json();

          if(Array.isArray(ipoData)){
            searchIPOs = [...searchIPOs, ...ipoData];
          }else if(Array.isArray(ipoData.ipos)){
            searchIPOs = [...searchIPOs, ...ipoData.ipos];
          }

          // Refresh the current IPO table with the additional records.
          renderRecent(searchIPOs);
        }
      }catch(searchError){
        console.warn("Autocomplete source unavailable:", searchError);
      }
    })();
    // Load market-level GMP intelligence independently so a weekly
    // analytics failure never blocks the main dashboard.
    loadWeeklyGMP();


  }catch(error){

    console.error(
      "Dashboard error:",
      error
    );

    leadersBox.innerHTML =
      `<div class="empty">
        Dashboard data unavailable.
       </div>`;

    losersBox.innerHTML =
      `<div class="empty">
        Dashboard data unavailable.
       </div>`;

    recentTable.innerHTML =
      `<tr>
        <td colspan="6" class="empty">
          Dashboard data unavailable.
        </td>
      </tr>`;

  }

}

