

const input = document.getElementById("companyInput");
const btn = document.getElementById("goBtn");
const searchSuggestions = document.getElementById("searchSuggestions");

let trackedIPOs = [];
let searchIPOs = [];
let suggestionItems = [];
let activeSuggestion = -1;
const statusBox = document.getElementById("statusBox");
const errorBox = document.getElementById("errorBox");
const resultBox = document.getElementById("resultBox");

const trackedCount = document.getElementById("trackedCount");
const openCount = document.getElementById("openCount");
const upcomingCount = document.getElementById("upcomingCount");
const closingCount = document.getElementById("closingCount");
const allottedCount = document.getElementById("AllottedCount");
const closedCount = document.getElementById("closedCount");
const gmpCount = document.getElementById("gmpCount");
const averageGmp = document.getElementById("averageGmp");

const leadersBox = document.getElementById("leadersBox");
const losersBox = document.getElementById("losersBox");
const recentTable = document.getElementById("recentTable");
const currentGmpGrid = document.getElementById("currentGmpGrid");
const currentGmpTableView = document.getElementById("currentGmpTableView");
const gridViewBtn = document.getElementById("gridViewBtn");
const tableViewBtn = document.getElementById("tableViewBtn");


