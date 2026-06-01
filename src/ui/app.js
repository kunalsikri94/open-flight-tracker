const endpoints = {
  health: "/api/health",
  watches: "/api/watches",
  deals: "/api/deals",
  attempts: "/api/attempts",
  sources: "/api/sources",
  run: "/api/monitor/run"
};

const today = new Date();
const depart = new Date(today);
depart.setDate(today.getDate() + 30);
const ret = new Date(depart);
ret.setDate(depart.getDate() + 7);
document.querySelector('[name="departureDate"]').value = depart.toISOString().slice(0, 10);
document.querySelector('[name="returnDate"]').value = ret.toISOString().slice(0, 10);

document.getElementById("watch-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = {
    name: String(form.get("name")),
    origin: String(form.get("origin")).toUpperCase(),
    destination: String(form.get("destination")).toUpperCase(),
    departureDate: String(form.get("departureDate")),
    returnDate: form.get("tripMode") === "one_way" ? null : String(form.get("returnDate") || ""),
    tripMode: String(form.get("tripMode")),
    adults: Number(form.get("adults")),
    currency: String(form.get("currency")),
    maxPrice: form.get("maxPrice") ? Number(form.get("maxPrice")) : null,
    enabled: true
  };
  await requestJson(endpoints.watches, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
  await load();
});

document.getElementById("run-now").addEventListener("click", async () => {
  setText("status-line", "Running source checks...");
  await requestJson(endpoints.run, { method: "POST" });
  await load();
});

async function load() {
  const [health, watches, deals, attempts, sources] = await Promise.all([
    requestJson(endpoints.health),
    requestJson(endpoints.watches),
    requestJson(endpoints.deals),
    requestJson(endpoints.attempts),
    requestJson(endpoints.sources)
  ]);

  setText(
    "status-line",
    `${health.monitor.running ? "Running" : "Idle"} | Poll ${health.settings.pollMinutes} min | Ollama ${health.ollama.enabled ? health.ollama.model : "off"}`
  );
  renderList("source-list", sources, renderSource, "No sources configured.");
  renderList("watch-list", watches, renderWatch, "No watches yet.");
  renderList("deal-list", deals.slice(0, 20), renderDeal, "No deals captured yet.");
  renderList("attempt-list", attempts.slice(0, 50), renderAttempt, "No source visits logged yet.");
}

async function requestJson(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const payload = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(payload.error || "Request failed");
  }
  return response.json();
}

function setText(id, value) {
  document.getElementById(id).textContent = value;
}

function renderList(id, items, renderer, emptyText) {
  const root = document.getElementById(id);
  root.innerHTML = "";
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "meta";
    empty.textContent = emptyText;
    root.appendChild(empty);
    return;
  }
  for (const item of items) {
    root.appendChild(renderer(item));
  }
}

function renderSource(source) {
  const node = item(source.name, source.reason, source.policy.join(" | "));
  node.appendChild(badge(source.enabled && source.configured ? "active" : "inactive", source.enabled ? "good" : "warn"));
  return node;
}

function renderWatch(watch) {
  return item(
    watch.name,
    `${watch.origin} -> ${watch.destination} | ${watch.departureDate}${watch.returnDate ? ` to ${watch.returnDate}` : ""}`,
    `${watch.adults} adult${watch.adults === 1 ? "" : "s"} | ${watch.currency}${watch.maxPrice ? ` | max ${watch.maxPrice}` : ""}`
  );
}

function renderDeal(deal) {
  const node = item(
    `${deal.origin} -> ${deal.destination} | ${deal.priceAmount} ${deal.currency}`,
    `${deal.departureDate}${deal.returnDate ? ` to ${deal.returnDate}` : ""} | ${deal.sourceName}${deal.airline ? ` | ${deal.airline}` : ""}`,
    deal.summary || `${deal.exact ? "Exact result" : "Observed result"}${deal.riskFlags.length ? ` | ${deal.riskFlags.join(", ")}` : ""}`
  );
  node.appendChild(badge(deal.exact ? "exact" : "observed", deal.exact ? "good" : "warn"));
  if (deal.bookingUrl) {
    const link = document.createElement("a");
    link.href = deal.bookingUrl;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = "Open result";
    node.appendChild(link);
  }
  return node;
}

function renderAttempt(attempt) {
  const tone = attempt.status === "price_found" ? "good" : attempt.status === "blocked" || attempt.status === "error" ? "bad" : "warn";
  const node = item(
    `${attempt.sourceName} | ${attempt.status.replaceAll("_", " ")}`,
    attempt.priceAmount ? `${attempt.priceAmount} ${attempt.currency}` : attempt.message,
    new Date(attempt.capturedAt).toLocaleString()
  );
  node.appendChild(badge(attempt.status.replaceAll("_", " "), tone));
  if (attempt.url) {
    const link = document.createElement("a");
    link.href = attempt.url;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = "Visited URL";
    node.appendChild(link);
  }
  return node;
}

function item(title, subtitle, meta) {
  const node = document.createElement("article");
  node.className = "item";
  node.append(
    Object.assign(document.createElement("strong"), { textContent: title }),
    Object.assign(document.createElement("span"), { className: "meta", textContent: subtitle }),
    Object.assign(document.createElement("span"), { className: "meta", textContent: meta })
  );
  return node;
}

function badge(text, tone) {
  const node = document.createElement("span");
  node.className = `badge ${tone}`;
  node.textContent = text;
  return node;
}

void load();
setInterval(load, 15_000);
