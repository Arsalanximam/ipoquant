function closeSuggestions(){
  searchSuggestions.classList.remove("show");
  searchSuggestions.innerHTML = "";
  suggestionItems = [];
  activeSuggestion = -1;
}

function getLocalSearchMatches(query){
  const q = String(query || "").trim().toLowerCase();

  if(!q){
    return [];
  }

  const source = [
    ...searchIPOs,
    ...trackedIPOs,
  ];

  const seen = new Set();

  return source
    .filter(item => {
      const company = String(item.company || "").trim();
      if(!company) return false;

      const key = company.toLowerCase();
      if(seen.has(key)) return false;

      seen.add(key);
      return key.includes(q);
    })
    .sort((a,b) => {
      const an = String(a.company || "").toLowerCase();
      const bn = String(b.company || "").toLowerCase();
      const aStarts = an.startsWith(q) ? 0 : 1;
      const bStarts = bn.startsWith(q) ? 0 : 1;
      return aStarts - bStarts || an.localeCompare(bn);
    })
    .slice(0, 20);
}

function renderSuggestions(matches){
  suggestionItems = matches;
  activeSuggestion = -1;

  if(!matches.length){
    searchSuggestions.innerHTML = `
      <div class="search-empty">
        No IPO found for this search.
      </div>
    `;
    searchSuggestions.classList.add("show");
    return;
  }

  searchSuggestions.innerHTML = matches.map((item,index) => {
    const status = formatIPOStatus(getCurrentIPOStatus(item));
    const price = item.price !== null && item.price !== undefined
      ? `₹${escapeHTML(item.price)}`
      : "";

    return `
      <button
        type="button"
        class="search-suggestion"
        data-index="${index}"
        role="option"
        aria-label="${escapeHTML(currentGmpDisplayName(item.company))} ${status}${price ? `, ${price}` : ""}"
      >
        <span class="search-suggestion-name">${escapeHTML(currentGmpDisplayName(item.company))}</span>
        <span class="search-suggestion-meta">${status}${price ? ` · ${price}` : ""}</span>
      </button>
    `;
  }).join("");

  searchSuggestions.classList.add("show");

  searchSuggestions.querySelectorAll(".search-suggestion").forEach(button => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.index);
      const item = suggestionItems[index];
      if(!item) return;

      input.value = item.company;
      closeSuggestions();
      rateIPO();
    });
  });
}

let searchRequestId = 0;

async function updateSuggestions(query){
  const q = String(query || "").trim();
  const requestId = ++searchRequestId;

  if(!q){
    closeSuggestions();
    return;
  }

  // Show local results immediately while the full database search loads.
  renderSuggestions(getLocalSearchMatches(q));

  try{
    const response = await fetch(
      `/api/search?q=${encodeURIComponent(q)}`
    );

    if(!response.ok){
      return;
    }

    const data = await response.json();

    // Ignore an older response if the user has already typed more.
    if(requestId !== searchRequestId){
      return;
    }

    const matches = Array.isArray(data.ipos)
      ? data.ipos
      : [];

    renderSuggestions(matches);

  }catch(error){
    console.warn("IPO search unavailable:", error);
  }
}


function updateSuggestionActive(){
  const buttons = searchSuggestions.querySelectorAll(".search-suggestion");
  buttons.forEach((button,index) => {
    button.classList.toggle("active", index === activeSuggestion);
  });
}

