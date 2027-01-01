import { useEffect, useMemo, useState } from "react";

const API_URL = "http://localhost:5000/api";

function App() {
  const [queueData, setQueueData] = useState(null);
  const [customerName, setCustomerName] = useState("");
  const [selectedCounter, setSelectedCounter] = useState("A");
  const [activeCounter, setActiveCounter] = useState("A");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  async function loadQueue() {
    try {
      const response = await fetch(`${API_URL}/queue`);
      const result = await response.json();

      if (!response.ok) throw new Error(result.message || "Could not load queue.");
      setQueueData(result);
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQueue();
  }, []);

  function showMessage(text, type = "success") {
    setMessage(text);
    setMessageType(type);
  }

  const counter = queueData?.counters?.[activeCounter];

  const stats = useMemo(() => {
    if (!counter) return { waiting: 0, completed: 0, total: 0 };
    return {
      waiting: counter.waiting.length,
      completed: counter.completed.length,
      total: counter.waiting.length + counter.completed.length + (counter.serving ? 1 : 0)
    };
  }, [counter]);

  async function createToken(event) {
    event.preventDefault();

    if (!customerName.trim()) {
      return showMessage("Enter a customer name first.", "error");
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/tokens`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: customerName, counterId: selectedCounter })
      });
      const result = await response.json();

      if (!response.ok) throw new Error(result.message || "Could not create token.");

      setQueueData(result.data);
      setCustomerName("");
      setActiveCounter(selectedCounter);
      showMessage(`Token ${result.customer.token} created for ${result.customer.name}.`);
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function callNext() {
    try {
      const response = await fetch(`${API_URL}/counters/${activeCounter}/next`, {
        method: "POST"
      });
      const result = await response.json();

      if (!response.ok) throw new Error(result.message || "Could not call next token.");

      setQueueData(result.data);
      showMessage(result.message, "success");
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  const estimatedWait = (position) => position * 5;

  if (loading) {
    return <main className="loading-screen">Loading QueueLess...</main>;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-mark">Q</span>
          <span>QueueLess</span>
        </a>
        <div className="topbar-right">
          <span className="live-dot" />
          <span>Local queue system</span>
          <button className="button button-light button-small" onClick={loadQueue}>
            ↻ Refresh
          </button>
        </div>
      </header>

      <main className="page-content">
        <section className="page-heading">
          <div>
            <p className="eyebrow">QUEUE MANAGEMENT</p>
            <h1>Queue overview</h1>
            <p className="subtitle">Create tokens, manage counters and keep the line moving.</p>
          </div>
          <a className="button button-light export-button" href={`${API_URL}/export`}>
            ↓ Export data
          </a>
        </section>

        {message && (
          <div className={`notice ${messageType}`} role="status">
            <span>{message}</span>
            <button onClick={() => setMessage("")} aria-label="Dismiss message">×</button>
          </div>
        )}

        <section className="stats-grid">
          <StatCard label="People waiting" value={stats.waiting} icon="◷" tone="blue" />
          <StatCard label="Currently serving" value={counter?.serving ? 1 : 0} icon="◎" tone="purple" />
          <StatCard label="Completed today" value={stats.completed} icon="✓" tone="green" />
          <StatCard label="Total in this counter" value={stats.total} icon="#" tone="orange" />
        </section>

        <section className="main-grid">
          <div className="left-column">
            <section className="panel current-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">NOW SERVING</p>
                  <h2>Current token</h2>
                </div>
                <span className="counter-pill">Counter {activeCounter}</span>
              </div>

              {counter?.serving ? (
                <div className="serving-content">
                  <div className="serving-token">{counter.serving.token}</div>
                  <h3>{counter.serving.name}</h3>
                  <p>Being served now</p>
                </div>
              ) : (
                <div className="empty-serving">
                  <span className="empty-icon">◎</span>
                  <h3>No customer being served</h3>
                  <p>Call the next token when you're ready.</p>
                </div>
              )}

              <button className="button button-primary next-button" onClick={callNext}>
                Call next customer <span>→</span>
              </button>
            </section>

            <section className="panel create-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">NEW ARRIVAL</p>
                  <h2>Generate a token</h2>
                </div>
                <span className="form-icon">＋</span>
              </div>
              <form onSubmit={createToken}>
                <label htmlFor="customerName">Customer name</label>
                <input
                  id="customerName"
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  placeholder="Enter customer name"
                  maxLength={50}
                />

                <label htmlFor="counterSelect">Assign to counter</label>
                <select
                  id="counterSelect"
                  value={selectedCounter}
                  onChange={(event) => setSelectedCounter(event.target.value)}
                >
                  <option value="A">Counter A</option>
                  <option value="B">Counter B</option>
                </select>

                <button className="button button-dark submit-button" disabled={submitting}>
                  {submitting ? "Generating..." : "Generate token"}
                  <span>＋</span>
                </button>
              </form>
            </section>
          </div>

          <section className="panel queue-panel">
            <div className="panel-heading queue-heading">
              <div>
                <p className="eyebrow">LIVE WAITING LIST</p>
                <h2>Waiting queue</h2>
              </div>
              <select
                className="counter-select"
                value={activeCounter}
                onChange={(event) => setActiveCounter(event.target.value)}
                aria-label="Choose queue counter"
              >
                <option value="A">Counter A</option>
                <option value="B">Counter B</option>
              </select>
            </div>

            <div className="queue-summary">
              <span><strong>{counter?.waiting.length || 0}</strong> people in line</span>
              <span>~5 min / person</span>
            </div>

            {counter?.waiting.length ? (
              <div className="queue-list">
                {counter.waiting.map((person, index) => (
                  <div className="queue-item" key={person.id}>
                    <div className="queue-position">{String(index + 1).padStart(2, "0")}</div>
                    <div className="person-details">
                      <strong>{person.name}</strong>
                      <span>{person.token}</span>
                    </div>
                    <div className="wait-time">
                      <strong>{estimatedWait(index + 1)} min</strong>
                      <span>estimated</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-queue">
                <span className="empty-icon">☷</span>
                <h3>The queue is clear</h3>
                <p>New tokens will appear here.</p>
              </div>
            )}

            <div className="queue-footer">
              <span className="live-dot" />
              <span>Updates when you refresh or perform an action</span>
            </div>
          </section>
        </section>

        <footer className="footer">
          <span>QueueLess <span className="footer-dot">·</span> Queue management made simpler</span>
          <span>Learning project · Local data storage</span>
        </footer>
      </main>
    </div>
  );
}

function StatCard({ label, value, icon, tone }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

export default App;
