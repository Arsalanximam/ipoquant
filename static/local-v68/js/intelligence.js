function buildMechanicalVerdict(data, history, financials){

  /*
   * IPO Quant V2 engine
   *
   * Score includes market signals and up to 10 annual growth points.
   * Data confidence is reported separately so missing NSE category data does
   * not get mistaken for weak demand and does not artificially add points.
   *
   * Current weights:
   *   GMP            30
   *   Subscription   25
   *   GMP Momentum   15
   *   Rating         10
   *   Anchor          5
   *   Timing          5
   *
   * Peer comparisons are context only. The reporting basis may differ.
   */
  const analytics = history?.analytics || {};
  const signals = [];

  function addSignal(name, score, max, value, note, tone){
    if(score === null || score === undefined || max <= 0){
      return;
    }
    signals.push({name, score, max, value, note, tone});
  }

  const finite = v =>
    (
      typeof v === 'number' ||
      (typeof v === 'string' && v.trim() !== '')
    ) && Number.isFinite(Number(v));

  // 1) GMP — 30 points
  let gmpAvailable = false;
  if(finite(data.gmp_pct)){
    gmpAvailable = true;
    const pct = nullableNumber(data.gmp_pct) ?? NaN;
    let score;
    if(pct >= 30) score = 30;
    else if(pct >= 20) score = 27;
    else if(pct >= 10) score = 22;
    else if(pct >= 5) score = 17;
    else if(pct >= 0) score = 10;
    else score = 3;

    const tone = pct >= 10 ? 'positive' : pct > 0 ? 'neutral' : 'negative';
    addSignal(
      'GMP', score, 30,
      `${pct > 0 ? '+' : ''}${pct.toFixed(2)}%`,
      pct >= 20 ? 'Strong grey-market premium' :
      pct >= 10 ? 'Supportive grey-market premium' :
      pct > 0 ? 'Small positive premium' :
      'No positive premium signal',
      tone
    );
  }else if(finite(data.gmp_value)){
    gmpAvailable = true;
    const gmp = nullableNumber(data.gmp_value) ?? NaN;
    const score = gmp > 0 ? 16 : 7;
    addSignal(
      'GMP', score, 30,
      money(gmp),
      gmp > 0 ? 'Positive premium; percentage unavailable' : 'Flat or negative GMP',
      gmp > 0 ? 'neutral' : 'negative'
    );
  }

  // 2) Overall subscription — 25 points
  const sub = finite(data.sub_overall) ? Number(data.sub_overall) : null;
  if(sub !== null){
    const score = sub >= 10 ? 25 : sub >= 5 ? 21 : sub >= 2 ? 17 : sub >= 1 ? 12 : sub >= .5 ? 7 : 3;
    const tone = sub >= 2 ? 'positive' : sub >= 1 ? 'neutral' : 'negative';
    addSignal(
      'Subscription', score, 25, `${sub}x`,
      sub >= 10 ? 'Very strong overall demand' :
      sub >= 2 ? 'Strong overall demand' :
      sub >= 1 ? 'Issue is above 1x' :
      'Issue is below 1x',
      tone
    );
  }

  // 3) GMP momentum — 15 points
  const trend = String(analytics.trend || '').toLowerCase();
  const snapshotCount = Number(analytics.snapshot_count);
  let momentumAvailable = false;
  let momentumScore = null;
  let momentumTone = 'neutral';
  let momentumValue = 'Unknown';
  let momentumNote = 'No reliable historical direction yet';

  if(trend){
    momentumAvailable = true;
    if(trend.includes('up') || trend.includes('rise') || trend.includes('positive')){
      momentumScore = 15;
      momentumTone = 'positive';
      momentumValue = 'Rising';
      momentumNote = 'Recent GMP direction is improving';
    }else if(trend.includes('down') || trend.includes('fall') || trend.includes('negative')){
      momentumScore = 3;
      momentumTone = 'negative';
      momentumValue = 'Falling';
      momentumNote = 'Recent GMP direction is weakening';
    }else{
      momentumScore = 10;
      momentumTone = 'neutral';
      momentumValue = 'Stable';
      momentumNote = 'GMP is stable rather than accelerating';
    }
  }else if(Number.isFinite(snapshotCount) && snapshotCount >= 2){
    momentumAvailable = true;
    momentumScore = 8;
    momentumValue = 'Limited trend';
    momentumNote = 'Multiple snapshots exist, but no direction label was returned';
  }

  if(momentumAvailable){
    addSignal('GMP Momentum', momentumScore, 15, momentumValue, momentumNote, momentumTone);
  }

  // 4) Backend star rating — 10 points
  if(finite(data.star_rating)){
    const rating = Math.max(0, Math.min(5, Number(data.star_rating)));
    const score = rating / 5 * 10;
    const tone = rating >= 3.5 ? 'positive' : rating >= 2.5 ? 'neutral' : 'negative';
    addSignal('Rating', score, 10, `${rating.toFixed(1)}/5`, 'Backend rating signal', tone);
  }

  // 5) Anchor — 5 points
  if(data.anchor === true || data.anchor === false){
    addSignal(
      'Anchor', data.anchor ? 5 : 2, 5,
      data.anchor ? 'Yes' : 'No',
      data.anchor ? 'Anchor participation present' : 'No anchor participation found',
      data.anchor ? 'positive' : 'negative'
    );
  }

  // 6) Timing — 5 points. This is deliberately a small weight: an IPO being
  // near close should change urgency, not overwhelm its core signals.
  const parseDate = value => {
    const text = String(value || '').trim();
    if(!text) return null;
    const months = {
      jan:0,january:0,feb:1,february:1,mar:2,march:2,apr:3,april:3,
      may:4,jun:5,june:5,jul:6,july:6,aug:7,august:7,
      sep:8,sept:8,september:8,oct:9,october:9,nov:10,november:10,
      dec:11,december:11
    };
    let m = text.match(/^(\d{1,2})[-\/]([A-Za-z]+)[-\/](\d{2,4})$/);
    if(m){
      const month = months[m[2].toLowerCase()];
      if(month === undefined) return null;
      const year = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
      return new Date(year, month, Number(m[1]));
    }
    m = text.match(/^(\d{1,2})[-\/]([A-Za-z]+)$/);
    if(m){
      const month = months[m[2].toLowerCase()];
      if(month === undefined) return null;
      return new Date(new Date().getFullYear(), month, Number(m[1]));
    }
    m = text.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
    if(m) return new Date(Number(m[3]), Number(m[2])-1, Number(m[1]));
    const fallback = new Date(text);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  };

  const closeDate = parseDate(data.close_date);
  let timingScore = null;
  let timingValue = 'No flag';
  let timingNote = 'No immediate timing pressure';
  let timingTone = 'neutral';
  let daysToClose = null;

  const listingDateForTiming = parseDate(data.listing_date);

  if(closeDate){
    closeDate.setHours(0,0,0,0);
    const today = new Date();
    today.setHours(0,0,0,0);

    if(listingDateForTiming){
      listingDateForTiming.setHours(0,0,0,0);
    }

    // Once the listing date has arrived, timing is no longer an
    // application-window signal.
    if(listingDateForTiming && today >= listingDateForTiming){
      daysToClose = null;
      timingScore = 5;
      timingValue = 'Listed';
      timingNote = 'IPO has reached its listing date';
      timingTone = 'positive';
    }else{
      daysToClose = Math.round((closeDate - today) / 86400000);
      timingScore = daysToClose >= 0 && daysToClose <= 3 ? 5 : 4;
    if(daysToClose === 0){
      timingValue = 'Closing today';
      timingNote = 'High urgency — application window closes today';
      timingTone = 'negative';
    }else if(daysToClose === 1){
      timingValue = 'Closing tomorrow';
      timingNote = 'High urgency — application window is nearly closed';
      timingTone = 'negative';
    }else if(daysToClose > 1 && daysToClose <= 3){
      timingValue = `Closing in ${daysToClose}d`;
      timingNote = 'Application window is nearing close';
      timingTone = 'neutral';
    }else if(daysToClose > 3){
      timingValue = `${daysToClose}d to close`;
      timingNote = 'No immediate timing pressure';
      timingTone = 'positive';
      }else{
        timingValue = 'Closed';
        timingNote = 'Application window has passed';
        timingTone = 'negative';
      }
    }
  }

  if(timingScore !== null){
    addSignal('Timing', timingScore, 5, timingValue, timingNote, timingTone);
  }

  // Use consecutive annual periods from the financial pipeline.
  const metrics = financials?.financial_health?.metrics || {};
  for (const [key,title] of [["revenue_growth","Annual revenue"],["pat_growth","Annual profit after tax"]]){
    const growth = metrics[key];
    if(Number.isFinite(growth)){
      addSignal(title, growth>0?5:growth===0?2.5:0, 5, growth.toFixed(2)+"%",
        "Change versus the previous financial year", growth<0?"negative":growth>0?"positive":"neutral");
    }
  }
  const maxScore = signals.reduce((sum,s) => sum + s.max, 0);
  const earned = signals.reduce((sum,s) => sum + s.score, 0);
  const score = maxScore ? Math.round((earned / maxScore) * 100) : null;

  // Confidence is independent of the score. Missing category subscription
  // values therefore reduce certainty, not the underlying demand score.
  let confidence = 0;
  if(gmpAvailable) confidence += 25;
  if(sub !== null) confidence += 25;
  if(momentumAvailable) confidence += snapshotCount >= 3 ? 20 : 12;
  if(finite(data.star_rating)) confidence += 10;
  if(data.anchor === true || data.anchor === false) confidence += 5;
  if(data.price !== null && data.price !== undefined && data.lot_size) confidence += 10;
  if(data.open_date && data.close_date) confidence += 5;
  confidence = Math.min(100, Math.round(confidence));

  // Category subscription data is important supporting evidence.
  // Missing QIB/NII/Retail must reduce confidence rather than becoming 0x.
  const categoryValues = [
    nullableNumber(data.sub_qib),
    nullableNumber(data.sub_nii),
    nullableNumber(
      data.sub_ind != null ||
      data.data_quality?.fields?.sub_ind
      ? data.sub_ind
      : data.sub_retail
    )
  ];

  const categoryAvailable = categoryValues.filter(value =>
    value !== null && value >= 0
  ).length;

  if(categoryAvailable === 0){
    confidence = Math.min(confidence, 75);
  }else if(categoryAvailable === 1){
    confidence = Math.min(confidence, 85);
  }else if(categoryAvailable === 2){
    confidence = Math.min(confidence, 93);
  }

  let label = 'Insufficient data';
  let tone = 'mixed';
  if(score !== null){
    if(score >= 80){ label = 'Strong positive'; tone = 'positive'; }
    else if(score >= 65){ label = 'Positive'; tone = 'positive'; }
    else if(score >= 50){ label = 'Mixed'; tone = 'mixed'; }
    else { label = 'Weak'; tone = 'weak'; }
  }

  // Lifecycle-aware decision: never tell a user to APPLY after the
  // application window has closed or after the IPO has listed.
  const lifecycleStatus = getCurrentIPOStatus(data);

  const guard = [];
  const risks = [];
  const quality = data.data_quality || {};
  const fields = quality.fields || {};
  const historic = Object.keys(fields).filter(k=>fields[k]?.status==="historical");

  if(!gmpAvailable || sub===null || sub<0)
    guard.push("Missing premium or overall demand");

  if(data.fetched_at){
    const stamp = String(data.fetched_at);
    const age = Date.now()-Date.parse(/Z$|[+-]\d\d:\d\d$/.test(stamp)?stamp:stamp+"Z");
    if(!Number.isFinite(age) || age < -300000 || age > 3600000)
      guard.push("Snapshot time is invalid or over an hour old");
  }else guard.push("Snapshot time missing");

  if(!categoryAvailable) guard.push("No category breakdown");

  if(quality.source_agreement?.status==="conflicting" ||
     data.source_agreement==="conflicting" ||
     quality.subscription_conflicts?.length)
     guard.push("Sources disagree");

  if(historic.length)
    guard.push("Earlier values used for "+historic.map(
      k=>k.replace(/^sub_/,"").replaceAll("_"," ")
    ).join(", "));

  if(!["open","closing_soon"].includes(lifecycleStatus))
    guard.push("No confirmed open application window");

  const quote = financials?.valuation?.pe_post_issue;
  const peer = financials?.peer_valuation;
  const median = peer?.benchmarks?.pe?.median ?? peer?.median_pe;
  const count = peer?.benchmarks?.pe?.peer_count ?? peer?.peer_count;

  if(quote>0 && median>0 && count>=2 && Number.isFinite(quote) && Number.isFinite(median)){
    const diff=(quote/median-1)*100;
    risks.push("Post-issue P/E "+quote.toFixed(1)+"x vs peer median "+median.toFixed(1)+"x ("+
      (diff>0?"+":"")+diff.toFixed(1)+"%). "+
      (peer.period_verified && peer.basis_verified?"":"Comparison basis unverified."));
  }

  if(Number.isFinite(metrics.pat_growth)&&metrics.pat_growth<0)
    risks.push("Annual profit fell.");

  if(Number.isFinite(metrics.revenue_growth)&&metrics.revenue_growth<0)
    risks.push("Annual revenue fell.");
  let action = 'WAIT';
  let actionTone = 'neutral';
  if(lifecycleStatus === 'upcoming'){
    action = 'PRELIMINARY';
  }else if(lifecycleStatus === 'listed'){
    action = 'LISTED';
    actionTone = 'neutral';
  }else if(lifecycleStatus === 'closed'){
    action = 'CLOSED';
    actionTone = 'neutral';
  }else if(!["open","closing_soon"].includes(lifecycleStatus) || confidence<50 || (!gmpAvailable && sub===null)){
    action = 'WAIT';
  }else if(score !== null){
    if(!guard.length && score >= 75 && confidence >= 70){
      action = 'APPLY';
      actionTone = 'positive';
    }else if(score >= 60){
      action = 'WATCH';
      actionTone = 'neutral';
    }else{
      action = 'AVOID';
      actionTone = 'negative';
    }
  }

  return {
    signals, score, label, tone, coverage: maxScore,
    confidence, action, actionTone, lifecycleStatus, guard, risks,
    daysToClose, gmpAvailable, subAvailable: sub !== null,
    momentumAvailable
  };
}

function buildAnalysisV2(data, history, mechanical){
  const analytics = history?.analytics || {};
  const signals = mechanical?.signals || [];
  const positives = [];
  const risks = [];

  const gmpPct = nullableNumber(data.gmp_pct) ?? NaN;
  const gmpValue = nullableNumber(data.gmp_value) ?? NaN;
  const sub = nullableNumber(data.sub_overall) ?? NaN;
  const premium = Number(data.estimated_listing_premium);
  const trend = String(analytics.trend || '').toLowerCase();

  if(Number.isFinite(gmpPct) && gmpPct >= 10){
    positives.push(`GMP is ${gmpPct.toFixed(2)}% above the issue price.`);
  }else if(Number.isFinite(gmpValue) && gmpValue > 0){
    positives.push(`The grey-market premium is positive at ${money(gmpValue)}.`);
  }

  if(Number.isFinite(sub) && sub >= 2){
    positives.push(`Overall subscription is ${sub}x, showing meaningful demand.`);
  }

  if(trend.includes('rising') || trend.includes('up')){
    positives.push('Recent GMP history is moving upward.');
  }

  if(data.anchor === true){
    positives.push('Anchor participation is present in the available snapshot.');
  }

  if(Number.isFinite(gmpPct) && gmpPct <= 0){
    risks.push('GMP is flat or negative, so the grey-market signal is not supportive.');
  }else if(Number.isFinite(gmpPct) && gmpPct < 5){
    risks.push(`GMP is only ${gmpPct.toFixed(2)}%, which is a relatively small premium.`);
  }

  if(Number.isFinite(sub) && sub < 1){
    risks.push(`Overall subscription is ${sub}x, meaning the issue is below 1x on the available snapshot.`);
  }else if(Number.isFinite(sub) && sub < 2){
    risks.push(`Overall subscription is ${sub}x, which is positive but not yet a strong demand signal.`);
  }

  if(trend.includes('falling') || trend.includes('down')){
    risks.push('Recent GMP history is moving downward.');
  }

  if(analytics.snapshot_count !== undefined && Number(analytics.snapshot_count) < 2){
    risks.push('Only one historical snapshot is available, so trend confidence is limited.');
  }

  if(!positives.length){
    positives.push('No strong positive signal is available in the current data.');
  }
  if(!risks.length){
    risks.push('Category-wise QIB/NII/Retail subscription data is available in the latest snapshot, so demand quality can be assessed across all subscription categories.');
  }

  const breakdown = signals.map(signal => ({
    name: signal.name,
    earned: Number(signal.score),
    max: Number(signal.max),
    pct: signal.max ? Math.max(0, Math.min(100, Number(signal.score) / Number(signal.max) * 100)) : 0
  }));

  return {positives, risks, breakdown};
}



function nullableNumber(value){
  if(value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}


function buildDecisionIntelligence(data, history, mechanical){
  const analytics = history?.analytics || {};
  const gmpPct = nullableNumber(data.gmp_pct) ?? NaN;
  const gmpValue = nullableNumber(data.gmp_value) ?? NaN;
  const sub = nullableNumber(data.sub_overall) ?? NaN;
  const retail = nullableNumber(data.sub_retail);
  const qib = nullableNumber(data.sub_qib);
  const nii = nullableNumber(data.sub_nii);
  const trend = String(analytics.trend || '').toLowerCase();

  const listingScore = Number.isFinite(gmpPct)
    ? (gmpPct >= 30 ? 10 : gmpPct >= 20 ? 9 : gmpPct >= 10 ? 7.5 : gmpPct >= 5 ? 6 : gmpPct >= 0 ? 4 : 2)
    : (Number.isFinite(gmpValue) ? (gmpValue > 0 ? 6 : 4) : null);

  const demandScore = Number.isFinite(sub)
    ? (sub >= 10 ? 10 : sub >= 5 ? 9 : sub >= 2 ? 7.5 : sub >= 1 ? 6 : sub >= .5 ? 4 : 2)
    : null;

  const momentumScore = trend.includes('up') || trend.includes('rise') || trend.includes('positive')
    ? 10
    : trend.includes('down') || trend.includes('fall') || trend.includes('negative')
      ? 3
      : Number(analytics.snapshot_count) >= 2 ? 7 : null;

  const riskPoints = [];
  if(Number.isFinite(gmpPct) && gmpPct < 10) riskPoints.push('GMP support is limited');
  if(Number.isFinite(sub) && sub < 2) riskPoints.push('Overall demand is not yet strong');
  if(trend.includes('down') || trend.includes('fall')) riskPoints.push('GMP momentum is falling');
  if((trend === 'stable' || trend.includes('stable')) && Number.isFinite(gmpPct)) riskPoints.push('GMP is stable, not accelerating');
  if(Number.isFinite(retail) && retail < 1) riskPoints.push(`Retail demand is below 1x (${retail}x)`);
  if(Number.isFinite(qib) && qib < 1) riskPoints.push(`QIB demand is below 1x (${qib}x)`);
  if(data.anchor === false) riskPoints.push('No anchor participation found');
  if(analytics.snapshot_count !== undefined && Number(analytics.snapshot_count) < 2) riskPoints.push('Limited historical snapshots');

  let riskLevel = 'Moderate';
  if((mechanical?.score ?? 0) >= 80 && riskPoints.length <= 1) riskLevel = 'Low–Moderate';
  else if(riskPoints.length >= 4 || (mechanical?.score ?? 0) < 50) riskLevel = 'High';
  else if((mechanical?.score ?? 0) >= 75) riskLevel = 'Moderate';

  let summary = 'The available signals are strongly positive, but the application window has already closed, so this IPO is no longer actionable.';
  if(mechanical?.action === 'PRELIMINARY'){
    summary = 'Bidding has not opened. The preliminary score excludes unavailable demand data.';
  }else if(mechanical?.action === 'APPLY'){
    summary = 'The current GMP and demand signals clear the mechanical APPLY threshold, with the confidence level shown separately.';
  }else if(mechanical?.action === 'WATCH'){
    summary = 'The setup is promising but does not clear the stronger APPLY threshold on the available evidence.';
  }else if(mechanical?.action === 'AVOID'){
    summary = 'The current signal mix does not clear the mechanical entry threshold.';
  }

  const expectedProfit = (() => {
    if(!Number.isFinite(gmpValue) || !data.lot_size) return null;
    const match = String(data.lot_size).replace(/,/g,'').match(/\d+/);
    if(!match) return null;
    return Math.round(gmpValue * Number(match[0]));
  })();

  const parseDateForTiming = value => {
    const text = String(value || '').trim();
    if(!text) return null;
    const months = {
      jan:0,january:0,feb:1,february:1,mar:2,march:2,apr:3,april:3,
      may:4,jun:5,june:5,jul:6,july:6,aug:7,august:7,
      sep:8,sept:8,september:8,oct:9,october:9,nov:10,november:10,
      dec:11,december:11
    };
    let m = text.match(/^(\d{1,2})[-\/]([A-Za-z]+)[-\/](\d{2,4})$/);
    if(m){
      const month = months[m[2].toLowerCase()];
      const year = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
      if(month === undefined) return null;
      return new Date(year, month, Number(m[1]));
    }
    m = text.match(/^(\d{1,2})[-\/]([A-Za-z]+)$/);
    if(m){
      const month = months[m[2].toLowerCase()];
      if(month === undefined) return null;
      return new Date(new Date().getFullYear(), month, Number(m[1]));
    }
    m = text.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
    if(m) return new Date(Number(m[3]), Number(m[2])-1, Number(m[1]));
    const fallback = new Date(text);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  };

  const closeDate = parseDateForTiming(data.close_date);
  let daysToClose = null;
  let timingLabel = 'No immediate timing flag';
  let timingTone = 'positive';
  if(closeDate){
    closeDate.setHours(0,0,0,0);
    const today = new Date();
    today.setHours(0,0,0,0);
    daysToClose = Math.round((closeDate - today) / 86400000);
    if(daysToClose < 0){ timingLabel = 'Closing date has passed'; timingTone = 'warning'; }
    else if(daysToClose === 0){ timingLabel = 'Closing today'; timingTone = 'risk'; }
    else if(daysToClose === 1){ timingLabel = 'Closing tomorrow'; timingTone = 'warning'; }
    else if(daysToClose <= 3){ timingLabel = `Closing in ${daysToClose} days`; timingTone = 'warning'; }
  }

  const normalizeCategorySubscription = value => {
    const n = nullableNumber(value);
    return n === null || n < 0 ? null : n;
  };

  const categoryRows = [
    ['QIB', normalizeCategorySubscription(data.sub_qib)],
    ['NII', normalizeCategorySubscription(data.sub_nii)],
    ...(data.sub_ind!=null || data.data_quality?.fields?.sub_ind
      ? [['IND',normalizeCategorySubscription(data.sub_ind)]]
      : []),
    ...(data.sub_retail!=null ||
      (data.sub_ind==null && !data.data_quality?.fields?.sub_ind)
      ? [['Retail',normalizeCategorySubscription(data.sub_retail)]]
      : []),
    ['Overall', nullableNumber(data.sub_overall)]
  ];

  const strongestReason = Number.isFinite(gmpPct) && gmpPct >= 20
    ? `GMP is ${gmpPct.toFixed(2)}% above the issue price`
    : Number.isFinite(sub) && sub >= 2
      ? `overall subscription is ${sub}x`
      : Number.isFinite(gmpPct) && gmpPct > 0
        ? `reported GMP is ${gmpPct.toFixed(2)}% above issue price`
        : Number.isFinite(sub) && sub >= 1
          ? `reported overall subscription is ${sub}x`
          : 'No strong supporting market signal identified';

  const mainWatch = riskPoints.length
    ? riskPoints.slice(0,3).join(' · ')
    : 'No major negative signal was detected by this mechanical screen.';

  return {
    listingScore, demandScore, momentumScore, riskLevel, riskPoints,
    summary, expectedProfit, daysToClose, timingLabel, timingTone,
    categoryRows, strongestReason, mainWatch, retail, qib, nii
  };
}

