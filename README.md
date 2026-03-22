# Agentic RAG — Chat with Your Excel Data Using AI

Agentic RAG is a powerful tool designed to help you interact with your Excel data using natural language. Built with Google Gemini, it intelligently maps your questions to SQL queries, executes them live on your spreadsheets, and provides meaningful insights. Features include conversation memory, response caching, automated charting, and voice input.

---

## What It Does

- 💬 **Natural language queries** — Ask questions the way you'd ask a colleague
- 📊 **Auto-generates charts** — Results with 2+ rows automatically suggest bar, line, or pie charts
- 🧠 **Conversation memory** — It remembers your last 5 Q&As for context-aware follow-ups
- ⚡ **Response caching** — Identical questions return instantly without re-hitting the AI
- 🎤 **Voice input** — Speak your question with the mic button (Chrome works best)
- 📌 **Pin your charts** — Save important charts to a personal dashboard
- ⭐ **Favourite queries** — Star frequently used questions for quick re-run
- 🌙 **Dark / Light mode** — Because your eyes matter

---

## Tech Stack

| Layer     | Technology                                  |
|-----------|----------------------------------------------|
| Frontend  | React 18 · Vite · Vanilla CSS (no framework) |
| Backend   | FastAPI · Python 3.11                         |
| AI Model  | Google Gemini 2.5 Flash (via `google-generativeai`) |
| Database  | DuckDB (runs SQL on your Excel in-memory)    |
| Data      | Pandas · OpenPyXL                             |

---

## Project Structure

```
rag-sys/
├── excel-rag/
│   ├── backend/
│   │   ├── core/
│   │   │   ├── answer_generator.py   # Gemini prompt → natural language answer
│   │   │   ├── sql_generator.py      # Gemini prompt → SQL query
│   │   │   ├── excel_engine.py       # Loads Excel → DuckDB in-memory table
│   │   │   ├── rag_pipeline.py       # Orchestrates the full RAG flow
│   │   │   ├── cache.py              # Query-level caching layer
│   │   │   └── memory.py             # Per-session conversation memory
│   │   ├── routes/
│   │   │   ├── query.py              # POST /api/query (+ streaming)
│   │   │   ├── upload.py             # POST /api/upload
│   │   │   ├── schema.py             # GET /api/schema
│   │   │   ├── suggestions.py        # POST /api/suggestions
│   │   │   └── charts.py             # POST /api/chart-type
│   │   ├── data/                     # Drop your .xlsx files here
│   │   ├── main.py                   # FastAPI app entry point
│   │   ├── generate_report.py        # Benchmark / performance report generator
│   │   └── .env                      # Your API key goes here
│   └── frontend/
│       ├── src/
│       │   ├── App.jsx               # Main chat interface
│       │   ├── ChartView.jsx         # Chart rendering component
│       │   ├── Dashboard.jsx         # Pinned charts dashboard
│       │   └── utils/api.js          # API client helpers
│       ├── index.html
│       ├── vite.config.js            # Vite dev server + proxy config
│       └── package.json
├── requirements.txt                  # Python dependencies
└── README.md
```

---

## Getting Started

### Prerequisites

- **Python 3.10+**
- **Node.js 18+**
- A **Google Gemini API key** → [Get one here](https://aistudio.google.com/app/apikey)

---

### 1. Clone the repo

```bash
git clone https://github.com/your-username/rag-sys.git
cd rag-sys
```

### 2. Set up the backend

```bash
# Install Python dependencies
pip install -r requirements.txt

# Add your Gemini API key
# Open excel-rag/backend/.env and replace the placeholder:
# GEMINI_API_KEY=your_key_here
# GOOGLE_API_KEY=your_key_here

# Start the FastAPI server
cd excel-rag/backend
uvicorn main:app --reload --port 8000
```

> The backend will be live at **http://localhost:8000**
> API docs (Swagger UI) available at **http://localhost:8000/docs**

---

### 3. Set up the frontend

Open a new terminal:

```bash
cd excel-rag/frontend
npm install
npm run dev
```

> The app will open at **http://localhost:5173**

The Vite dev server is already configured to proxy all `/api` requests to the backend, so you don't need to touch anything.

---

### 4. Upload your Excel file & start asking

1. Click **Upload Excel** in the sidebar
2. Select any `.xlsx` or `.xls` file
3. Start typing questions in the chat input

That's it. No configuration needed.

---

## Example Questions You Can Ask

```
"Show the top 5 countries by GDP"
"How many records are in each region?"
"What is the average salary for each department?"
"Which employees have been here for more than 5 years?"
"Compare sales between Q1 and Q2"
```

---

## Environment Variables

Both `.env` files use the same keys. Add your Gemini API key to:

**`excel-rag/backend/.env`**
```env
GEMINI_API_KEY=your_key_here
GOOGLE_API_KEY=your_key_here
```

**`.env`** (project root, used for convenience)
```env
GEMINI_API_KEY=your_key_here
```

> ⚠️ Never commit your `.env` files with real API keys. Add `.env` to your `.gitignore`.

---

## Running a Performance Benchmark

Want to test how fast the system responds across multiple queries?

```bash
cd excel-rag/backend
python generate_report.py
```

This runs 6 benchmark queries against your Excel data and writes a performance report to `performance_report.md`, including response times and memory usage per query.

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + K` | Focus the input box |
| `Ctrl + H` | Toggle query history |
| `Ctrl + D` | Toggle dark/light mode |
| `Ctrl + B` | Open pinned charts dashboard |
| `Tab` | Accept autocomplete suggestion |
| `Escape` | Close open panels |

---

## Known Limitations

- Currently supports a **single Excel file at a time**. Re-uploading replaces the active dataset.
- Voice input works best in **Chrome**. Other browsers may not support the Web Speech API.
- The Gemini model used is `gemini-2.5-flash` — highly capable and fast, but subject to Google API rate limits on free tiers.
- Tables with **merged cells** or **multi-row headers** may not load cleanly. Flatten your data before uploading.

---

## Contributing

Found a bug? Have an idea? Pull requests are welcome. For major changes, please open an issue first to discuss what you'd like to change.

---

## License

MIT — free to use, modify, and distribute.

---

Built by **Muzammil Ali Baig**
