function escapeHTML(value){

  if(value === null || value === undefined){
    return "";
  }

  return String(value)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}


function plain(value){

  if(value === null || value === undefined || value === ""){
    return "—";
  }

  return escapeHTML(value);
}


function money(value){

  if(value === null || value === undefined){
    return "—";
  }

  return "₹" + Number(value).toLocaleString("en-IN");
}


function starsHTML(value){

    if (
        value === null ||
        value === undefined ||
        value === "" ||
        !Number.isFinite(Number(value))
    ) {
        return "Unavailable";
    }

    const full = Math.max(
        0, Math.min(5, Math.round(Number(value)))
    );

    let html = "";

    for(let i = 1; i <= 5; i++){

        html += `<span class="${i <= full
            ? "star-on"
            : "star-off"}">${i <= full
            ? "&#9733;"
            : "&#9734;"}</span>`;
    }

    return html;
}


function formatDate(value){

  if(!value){
    return "—";
  }

  try{

    return new Date(value).toLocaleString("en-IN",{
      day:"2-digit",
      month:"short",
      hour:"2-digit",
      minute:"2-digit"
    });

  }catch{

    return value;

  }
}


function formatIPODate(value){

  if(!value){
    return "—";
  }

  try{

    const parsed = new Date(value);

    if(Number.isNaN(parsed.getTime())){
      return escapeHTML(value);
    }

    return parsed.toLocaleDateString("en-IN",{
      day:"2-digit",
      month:"short",
      year:"numeric"
    });

  }catch{

    return escapeHTML(value);

  }
}


