input.addEventListener("input", () => {
  updateSuggestions(input.value);
});

input.addEventListener("keydown", event => {
  if(!searchSuggestions.classList.contains("show")){
    return;
  }

  if(event.key === "ArrowDown"){
    event.preventDefault();
    if(suggestionItems.length){
      activeSuggestion = (activeSuggestion + 1) % suggestionItems.length;
      updateSuggestionActive();
    }
    return;
  }

  if(event.key === "ArrowUp"){
    event.preventDefault();
    if(suggestionItems.length){
      activeSuggestion = activeSuggestion <= 0
        ? suggestionItems.length - 1
        : activeSuggestion - 1;
      updateSuggestionActive();
    }
    return;
  }

  if(event.key === "Enter" && activeSuggestion >= 0){
    event.preventDefault();
    const item = suggestionItems[activeSuggestion];
    if(item){
      input.value = item.company;
      closeSuggestions();
      rateIPO();
    }
  }

  if(event.key === "Escape"){
    closeSuggestions();
  }
});

document.addEventListener("click", event => {
  if(!event.target.closest(".search-wrap")){
    closeSuggestions();
  }
});

btn.addEventListener(
  "click",
  rateIPO
);



/* Load dashboard immediately */

loadDashboard();

