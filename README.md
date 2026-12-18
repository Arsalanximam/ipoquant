<!-- ipoquant-overview -->
<div align="center">

# IPO Quant

### Indian IPO Intelligence & Market Analytics

Track Indian Mainboard and SME IPOs from announcement through listing day.

[![Live Website](https://img.shields.io/badge/OPEN_LIVE_DASHBOARD-F5C55B?style=for-the-badge&logo=cloudflare&logoColor=111827)](https://ipoquant.mdarsalanimam.workers.dev/)

![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare_Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=flat-square)

**Developed by [Arsalan Imam](https://github.com/Arsalanximam)**

[Overview](#overview) | [Features](#features) | [Screenshots](#screenshots) | [Architecture](#architecture) | [Installation](#installation)

</div>

---

## Overview

IPO Quant is a full-stack financial research platform that brings Indian IPO announcements, subscription demand, company financials and historical listing performance into a single dashboard.

The project combines automated data collection, financial analytics, historical storage and a responsive web interface to help users research public offerings.

[![IPO Quant dashboard](docs/ipoquant/dashboard.png)](https://ipoquant.mdarsalanimam.workers.dev/)

## Features

| Module | Capabilities |
|---|---|
| Market Dashboard | Upcoming, open, closing soon and closed IPO tracking |
| Quant AI | Natural-language research interface |
| Market Heatmap | Interactive, colour-coded market indicators |
| Company Research | Business overview, financial performance and risks |
| Subscription Analytics | QIB, NII, Retail and SME individual investor demand |
| IPO Comparison | Side-by-side company and financial analysis |
| Historical Research | Historical listing outcomes and performance analysis |
| IPO Calendar | Application, allotment and listing dates |
| Market Filters | Mainboard, SME, status and company search |
| Responsive Design | Desktop and mobile layouts |

## Screenshots

### Interactive Market Heatmap

![IPO market heatmap](docs/ipoquant/heatmap.png)

The heatmap follows the market table filters and displays available percentages, ratings and source update times.

### Mobile Experience

<div align="center">

<img src="docs/ipoquant/mobile.png" width="320" alt="IPO Quant mobile dashboard">

</div>

## Technology Stack

| Layer | Technologies |
|---|---|
| Backend | Python, FastAPI, Uvicorn |
| Frontend | HTML5, CSS3, JavaScript |
| Database | SQLite, SQLAlchemy |
| Data Collection | Requests, BeautifulSoup, Playwright |
| Scheduling | APScheduler |
| Document Processing | PyPDF |
| Testing | Python unittest, Playwright |
| Deployment | Cloudflare Workers |
| Version Control | Git, GitHub |

## Architecture

~~~mermaid
flowchart TD
    A[NSE and InvestorGain] --> B[Python Data Collectors]
    B --> C[Validation and Normalisation]
    C --> D[(SQLite Historical Snapshots)]
    D --> E[FastAPI Backend]
    E --> F[Local Research Dashboard]
    E --> G[Financial Analytics]
    G --> F
    A --> H[Cloudflare Worker]
    I[Exported Market Data] --> H
    H --> J[Public Web Dashboard]
~~~

The local application maintains historical snapshots and supports research workflows. The public dashboard combines exported information with announcements and market indicators retrieved through Cloudflare Workers.

Different datasets may have different refresh times.

## Engineering Highlights

### Data Quality

- Company name normalisation and duplicate detection
- Validation of financial and subscription values
- Historical snapshot preservation
- Source and retrieval timestamp tracking
- Missing data handling

### Subscription Analytics

- Qualified Institutional Buyers (QIB)
- Non-Institutional Investors (NII)
- Retail Individual Investors
- SME Individual Investors (IND)
- Overall subscription multiples

SME individual demand is tracked separately from retail demand. Derived subscription multiples use available bid and allocation information.

### Performance and Reliability

- Scheduled market refreshes
- Cached external data requests
- Responsive table filtering
- Historical data storage
- Regression testing
- Cloudflare edge delivery

## Installation

### Prerequisites

- Python 3.11 or a compatible version
- Git
- Node.js for Cloudflare development

### 1. Clone the repository

~~~bash
git clone https://github.com/Arsalanximam/ipoquant.git
cd ipoquant
~~~

Run the following commands from the directory containing `requirements.txt` and `app/main.py`.

### 2. Create a virtual environment

~~~powershell
python -m venv .venv
~~~

### 3. Install dependencies

~~~powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m playwright install chromium
~~~

### 4. Start the application

~~~powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
~~~

| Service | Address |
|---|---|
| Local Dashboard | http://127.0.0.1:8000 |
| API Documentation | http://127.0.0.1:8000/docs |
| Public Website | https://ipoquant.mdarsalanimam.workers.dev/ |

A fresh installation needs time to collect market snapshots.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/dashboard` | Market dashboard data |
| GET | `/api/ipos` | Current IPO records |
| GET | `/api/ipo/{company}/financials` | Company financial information |
| GET | `/api/ipo/{company}/history` | Historical snapshots |
| GET | `/api/ipo/{company}/subscription-trends` | Subscription trends |
| GET | `/api/historical/explorer` | Historical listing outcomes |
| GET | `/api/research/historical-accuracy` | Historical error analysis |

## Testing

Run market regression tests with:

~~~powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -p "test_market*.py" -v
~~~

The market test suite covers company identity, date matching, subscription parsing, SME calculations, validation and database migration.

## Data Sources

- [National Stock Exchange of India](https://www.nseindia.com/)
- [InvestorGain](https://www.investorgain.com/)
- Historical listing datasets and available offer documents

Source availability and reporting frequency may vary.

## Roadmap

- [ ] Expanded historical backtesting
- [ ] Additional independent data verification
- [ ] Improved financial benchmarking
- [ ] Personalised IPO watchlists and alerts
- [ ] More comprehensive historical analytics

## Disclaimer

IPO Quant is an educational and research project. Grey market premiums are unofficial indicators. Approximate rupee amounts may be derived from rounded source percentages.

Market information may be incomplete or delayed. Historical performance does not guarantee future results. Verify information using official offer documents before making investment decisions.

---

<div align="center">

### Developed by Arsalan Imam

[![GitHub](https://img.shields.io/badge/GitHub-Arsalanximam-181717?style=for-the-badge&logo=github)](https://github.com/Arsalanximam)
[![Website](https://img.shields.io/badge/Explore-IPO_Quant-F5C55B?style=for-the-badge)](https://ipoquant.mdarsalanimam.workers.dev/)

</div>
<!-- end-ipoquant-overview -->

