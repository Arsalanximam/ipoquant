function renderWeeklyGMPList(targetId, items, mode){
  const target = document.getElementById(targetId);
  if(!target) return;

  if(!Array.isArray(items) || !items.length){
    const emptyMessage = mode === "mover"
      ? "No directional GMP movement recorded this week. The available weekly snapshots are unchanged."
      : "No weekly GMP data available.";
    target.innerHTML = `<div class="weekly-empty">${emptyMessage}</div>`;
    return;
  }

  target.innerHTML = items.map((item,index) => {
    const company = escapeHTML(currentGmpDisplayName(item.company || "Unknown IPO"));
    const value = item.gmp_value === null || item.gmp_value === undefined
      ? "—"
      : money(item.gmp_value);
    const change = item.change == null
        ? NaN : Number(item.change);
    const changeText = Number.isFinite(change)
      ? `${change > 0 ? "+" : ""}${money(change)}`
      : "—";
    const changeClass = change > 0
      ? "weekly-change-up"
      : change < 0
        ? "weekly-change-down"
        : "weekly-meta";
    const changeLabel = mode === "leader"
      ? `${formatIPOStatus(getCurrentIPOStatus(item))} · ${Number(item.snapshot_count) || 0} snapshots`
      : mode === "mover"
        ? `Week change · ${changeText}`
        : `${formatIPOStatus(getCurrentIPOStatus(item))} · Week change ${changeText}`;

    return `
      <div class="weekly-row">
        <div class="weekly-rank">${index + 1}</div>
        <div>
          <div class="weekly-name">${company}</div>
          <div class="weekly-meta">${escapeHTML(changeLabel)}</div>
        </div>
        <div>
          <div class="weekly-value">${value}</div>
          ${mode === "mover" ? `<div class="${changeClass}">${changeText}</div>` : ""}
        </div>
      </div>
    `;
  }).join("");
}


function renderWeeklySubscriptionList(targetId, items, mode){
  const target = document.getElementById(targetId);
  if(!target) return;
  if(!Array.isArray(items) || !items.length){
    target.innerHTML = `<div class="subscription-intel-empty">No directional subscription movement recorded this week. The available snapshots do not show a usable first-to-latest change.</div>`;
    return;
  }
  target.innerHTML = items.map((item,index) => {
    const company = escapeHTML(currentGmpDisplayName(item.company || "Unknown IPO"));
    const sub = item.subscription == null
        || String(item.subscription).trim() === ""
        ? NaN : Number(item.subscription);
    const change = item.subscription_change === null || item.subscription_change === undefined ? null : Number(item.subscription_change);
    const value = Number.isFinite(sub) ? `${sub}x` : "—";
    const changeText = Number.isFinite(change) ? `${change > 0 ? "+" : ""}${change}x` : "—";
    let meta = `${formatIPOStatus(getCurrentIPOStatus(item))}`;
    if(mode === "leader" || mode === "loser") meta += ` · ${Number.isFinite(change) ? `Week change ${changeText}` : "No earlier snapshot"}`;
    else meta += ` · Week change ${changeText}`;
    return `<div class="weekly-row"><div class="weekly-rank">${index+1}</div><div><div class="weekly-name">${company}</div><div class="weekly-meta">${escapeHTML(meta)}</div></div><div><div class="weekly-value">${value}</div>${mode === "rise" ? `<div class="weekly-change-up">${changeText}</div>` : mode === "fall" ? `<div class="weekly-change-down">${changeText}</div>` : ""}</div></div>`;
  }).join("");
}

async function loadWeeklyGMP(){
  const section = document.getElementById("weeklyGmpSection");
  try{
    const response = await fetch("/api/gmp-weekly");
    if(!response.ok){
      throw new Error(`Weekly GMP returned ${response.status}`);
    }

    const data = await response.json();

    const insufficientEl =
        document.getElementById("weeklyInsufficient");

    if (insufficientEl) {
        insufficientEl.textContent =
            data.insufficient_observation_count ?? "?";
    }

    const period = data.period || {};

    const periodEl = document.getElementById("weeklyPeriod");
    const averageEl = document.getElementById("weeklyAverage");
    const medianEl = document.getElementById("weeklyMedian");
    const highEl = document.getElementById("weeklyHigh");
    const lowEl = document.getElementById("weeklyLow");
    const highNoteEl = document.getElementById("weeklyHighNote");
    const lowNoteEl = document.getElementById("weeklyLowNote");
    const highCompanyEl = document.getElementById("weeklyHighCompany");
    const lowCompanyEl = document.getElementById("weeklyLowCompany");
    const highObservedEl = document.getElementById("weeklyHighObserved");
    const lowObservedEl = document.getElementById("weeklyLowObserved");

    if(periodEl) periodEl.textContent = period.label || "This week";
    if(averageEl) averageEl.textContent = money(data.company_average_gmp);

    const risingEl = document.getElementById("weeklyRising");
    const fallingEl = document.getElementById("weeklyFalling");
    const unchangedEl = document.getElementById("weeklyUnchanged");
    const snapshotsEl = document.getElementById("weeklySnapshots");
    if(risingEl) risingEl.textContent = Number(data.rising_count || 0);
    if(fallingEl) fallingEl.textContent = Number(data.falling_count || 0);
    if(unchangedEl) unchangedEl.textContent = Number(data.unchanged_count || 0);
    if(snapshotsEl) snapshotsEl.textContent = Number(data.snapshot_count || 0);
    if(medianEl) medianEl.textContent = money(data.company_median_gmp);

    const subscriptionAverageEl = document.getElementById("subscriptionAverage");
    const subscriptionMedianEl = document.getElementById("subscriptionMedian");
    const subscriptionAbove1El = document.getElementById("subscriptionAbove1");
    const subscriptionDemandReadEl = document.getElementById("subscriptionDemandRead");
    const subscriptionDemandNoteEl = document.getElementById("subscriptionDemandNote");
    if(subscriptionAverageEl) subscriptionAverageEl.textContent = Number.isFinite(Number(data.subscription_average)) ? `${Number(data.subscription_average)}x` : "—";
    if(subscriptionMedianEl) subscriptionMedianEl.textContent = Number.isFinite(Number(data.subscription_median)) ? `${Number(data.subscription_median)}x` : "—";
    if(subscriptionAbove1El) subscriptionAbove1El.textContent = `${Number(data.subscription_above_1_count || 0)} / ${Number(data.subscription_available_count || 0)}`;
    if(subscriptionDemandReadEl) subscriptionDemandReadEl.textContent = data.subscription_demand_read || "—";
    if(subscriptionDemandNoteEl){
      const strong = Number(data.subscription_above_10_count || 0);
      const weak = Number(data.subscription_below_1_count || 0);
      subscriptionDemandNoteEl.textContent = `${strong} at ≥10x · ${weak} below 1x`;
    }

    const high = data.highest_observed;
    const low = data.lowest_observed;

    if(highEl) highEl.textContent = money(high?.gmp_value);
    if(lowEl) lowEl.textContent = money(low?.gmp_value);
    if(highNoteEl) highNoteEl.textContent = high?.company ? currentGmpDisplayName(high.company) : "No data";
    if(lowNoteEl) lowNoteEl.textContent = low?.company ? currentGmpDisplayName(low.company) : "No data";
    if(highCompanyEl) highCompanyEl.textContent = high?.company ? currentGmpDisplayName(high.company) : "No data";
    if(lowCompanyEl) lowCompanyEl.textContent = low?.company ? currentGmpDisplayName(low.company) : "No data";
    if(highObservedEl) highObservedEl.textContent = money(high?.gmp_value);
    if(lowObservedEl) lowObservedEl.textContent = money(low?.gmp_value);

    renderWeeklyGMPList("weeklyLeaders", data.leaders, "leader");
    renderWeeklyGMPList("weeklyLosers", data.losers, "loser");
    renderWeeklyGMPList("weeklyMoversUp", data.movers_up, "mover");
    renderWeeklyGMPList("weeklyMoversDown", data.movers_down, "mover");

    const subAvailable = document.getElementById("subscriptionAvailable");
    if(subAvailable) subAvailable.textContent = `${Number(data.subscription_available_count || 0)} IPOs with subscription data`;
    renderWeeklySubscriptionList("subscriptionLeaders", data.subscription_leaders, "leader");
    renderWeeklySubscriptionList("subscriptionLosers", data.subscription_losers, "loser");
    renderWeeklySubscriptionList("subscriptionRisers", data.subscription_risers, "rise");
    renderWeeklySubscriptionList("subscriptionFalls", data.subscription_falls, "fall");

  }catch(error){
    console.warn("Weekly GMP intelligence unavailable:", error);
    if(section){
      const ids = ["weeklyLeaders","weeklyLosers","weeklyMoversUp","weeklyMoversDown"];
      ids.forEach(id => {
        const el = document.getElementById(id);
        if(el) el.innerHTML = `<div class="weekly-empty">Weekly GMP data unavailable.</div>`;
      });
      const periodEl = document.getElementById("weeklyPeriod");
      if(periodEl) periodEl.textContent = "Unavailable";
    }
  }
}


