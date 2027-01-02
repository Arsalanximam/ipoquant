function parseIPODate(value, endOfDay = false){

  if(value === null || value === undefined){
    return null;
  }

  const text = String(value).trim();

  if(!text){
    return null;
  }

  // ISO format: YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss
  let match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);

  if(match){

    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);

    const date = new Date(year, month, day);

    if(Number.isNaN(date.getTime())){
      return null;
    }

    if(endOfDay){
      date.setHours(23,59,59,999);
    }

    return date;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  match = text.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);

  if(match){

    const day = Number(match[1]);
    const month = Number(match[2]) - 1;
    const year = Number(match[3]);

    const date = new Date(year, month, day);

    if(Number.isNaN(date.getTime())){
      return null;
    }

    if(endOfDay){
      date.setHours(23,59,59,999);
    }

    return date;
  }

  // DD Mon YYYY / DD Mon, YYYY / DD Month YYYY
  match = text.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})/);

  if(match){

    const day = Number(match[1]);
    const monthText = match[2].toLowerCase();
    const year = Number(match[3]);

    const months = {
      jan:0,
      january:0,
      feb:1,
      february:1,
      mar:2,
      march:2,
      apr:3,
      april:3,
      may:4,
      jun:5,
      june:5,
      jul:6,
      july:6,
      aug:7,
      august:7,
      sep:8,
      sept:8,
      september:8,
      oct:9,
      october:9,
      nov:10,
      november:10,
      dec:11,
      december:11
    };

    if(Object.prototype.hasOwnProperty.call(months,monthText)){

      const date = new Date(
        year,
        months[monthText],
        day
      );

      if(Number.isNaN(date.getTime())){
        return null;
      }

      if(endOfDay){
        date.setHours(23,59,59,999);
      }

      return date;
    }
  }

  // DD Mon / DD-MMM without a year.
  // The IPO API commonly returns dates like "8-Sep" or "16-Sep".
  match = text.match(/^(\d{1,2})[\s-]+([A-Za-z]+)$/);

  if(match){

    const day = Number(match[1]);
    const monthText = match[2].toLowerCase();

    const months = {
      jan:0,
      january:0,
      feb:1,
      february:1,
      mar:2,
      march:2,
      apr:3,
      april:3,
      may:4,
      jun:5,
      june:5,
      jul:6,
      july:6,
      aug:7,
      august:7,
      sep:8,
      sept:8,
      september:8,
      oct:9,
      october:9,
      nov:10,
      november:10,
      dec:11,
      december:11
    };

    if(Object.prototype.hasOwnProperty.call(months, monthText)){

      const now = new Date();
      const date = new Date(
        now.getFullYear(),
        months[monthText],
        day
      );

      if(Number.isNaN(date.getTime())){
        return null;
      }

      if(endOfDay){
        date.setHours(23,59,59,999);
      }

      return date;
    }
  }

  // Last-resort browser parsing.
  const fallback = new Date(text);

  if(Number.isNaN(fallback.getTime())){
    return null;
  }

  if(endOfDay){
    fallback.setHours(23,59,59,999);
  }

  return fallback;
}


/* =========================================================
   IPO STATUS V3
   One date-based status source for the dashboard + analysis.
   Closing Soon = currently open AND closing today/tomorrow.
   Listed takes priority over Closed.
   ========================================================= */
function formatIPOStatus(status){
  const labels = {
    upcoming: 'Upcoming',
    open: 'Open',
    closing_soon: 'Closing Soon',
    closed: 'Closed',
    listed: 'Listed',
    allotted: 'Allotted',
    unknown: 'Unknown'
  };
  return labels[String(status || '').trim().toLowerCase()] || 'Unknown';
}

function getCurrentIPOStatus(item){

  // V83: Preserve confirmed historical listings.
  if(
    String(item?.status||"")
    .trim()
    .toLowerCase()==="listed"
  ){
    return "listed";
  }



  if(!item){
    return "unknown";
  }

  const today = new Date();
  today.setHours(0,0,0,0);

  const openDate = parseIPODate(item.open_date, false);
  const closeDate = parseIPODate(item.close_date, true);
  const listingDate = parseIPODate(item.listing_date, false);

  if(listingDate){
    listingDate.setHours(0,0,0,0);
    if(today >= listingDate){
      return "listed";
    }
  }

  if(closeDate){
    const closeDay = new Date(closeDate);
    closeDay.setHours(0,0,0,0);

    if(today > closeDay){
      return "closed";
    }

    if(openDate){
      const openDay = new Date(openDate);
      openDay.setHours(0,0,0,0);

      if(today < openDay){
        return "upcoming";
      }

      if(today >= openDay && today <= closeDay){
        const daysToClose =
          Math.round((closeDay.getTime() - today.getTime()) / 86400000);

        if(daysToClose >= 0 && daysToClose <= 1){
          return "closing_soon";
        }

        return "open";
      }
    }
  }

  if(openDate){
    openDate.setHours(0,0,0,0);

    if(today < openDate){
      return "upcoming";
    }

    // We know the IPO has opened, but if the close date is unavailable,
    // do not trust a stale backend "listed" status.
    if(!closeDate){
      return "open";
    }
  }

  // Only fall back to the backend status when no lifecycle date is usable.
  // This avoids incorrectly showing every IPO as "listed".
  if(!openDate && !closeDate && !listingDate){
    return String(item.status || "unknown").trim().toLowerCase() || "unknown";
  }

  return "unknown";
}


function statusDisplay(status){
  return formatIPOStatus(status);
}


function isClosingSoonStatus(status){
  return String(status || "").trim().toLowerCase() === "closing_soon";
}


