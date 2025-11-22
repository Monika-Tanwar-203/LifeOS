const API_BASE = "http://localhost:5000";

async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(await res.text());
  try {
    return await res.json();
  } catch {
    return null;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  if (page === "tasks") initTasksPage();
  if (page === "dashboard") initDashboard();
  if (page === "feedback") initFeedbackPage();
});

// ----- TASKS PAGE -----

async function initTasksPage() {
  const form = document.getElementById("task-form");
  const list = document.getElementById("task-list");
  const statusFilter = document.getElementById("status-filter");

  let tasks = [];

  async function loadTasks() {
    try {
      tasks = await api("/api/tasks");
      renderTasks();
    } catch (err) {
      list.innerHTML = `<p>Could not load tasks.</p>`;
      console.error(err);
    }
  }

  function renderTasks() {
    const filter = statusFilter.value;
    const filtered =
      filter === "all" ? tasks : tasks.filter((t) => t.status === filter);

    if (!filtered.length) {
      list.innerHTML = `<p class="muted">No tasks yet. Add your first one!</p>`;
      return;
    }

    list.innerHTML = filtered
      .map(
        (t) => `
      <div class="card task-card" data-id="${t._id}">
        <div class="task-top">
          <div>
            <h3>${t.title}</h3>
            ${
              t.description
                ? `<p class="muted">${t.description}</p>`
                : "<p class='muted'>No description</p>"
            }
          </div>
          <span class="badge-soft">${t.status}</span>
        </div>
        <div class="task-bottom">
          <small class="muted">
            ${
              t.dueDate
                ? "Due: " + new Date(t.dueDate).toLocaleDateString()
                : "No due date"
            }
          </small>
          <div class="task-actions">
            <button class="btn-outline btn-small" data-action="progress">In-Progress</button>
            <button class="btn-outline btn-small" data-action="complete">Complete</button>
            <button class="btn-outline btn-small danger" data-action="delete">Delete</button>
          </div>
        </div>
      </div>`
      )
      .join("");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = {
      title: form.title.value.trim(),
      description: form.description.value.trim(),
      status: form.status.value,
      dueDate: form.dueDate.value || null,
    };
    if (!data.title) return;

    try {
      await api("/api/tasks", {
        method: "POST",
        body: JSON.stringify(data),
      });
      form.reset();
      form.status.value = "pending";
      await loadTasks();
    } catch (err) {
      alert("Error saving task");
      console.error(err);
    }
  });

  statusFilter.addEventListener("change", renderTasks);

  list.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const card = btn.closest(".task-card");
    const id = card.dataset.id;
    const action = btn.dataset.action;

    try {
      if (action === "delete") {
        await api(`/api/tasks/${id}`, { method: "DELETE" });
      } else {
        const status = action === "progress" ? "in-progress" : "completed";
        await api(`/api/tasks/${id}`, {
          method: "PUT",
          body: JSON.stringify({ status }),
        });
      }
      await loadTasks();
    } catch (err) {
      alert("Error updating task");
      console.error(err);
    }
  });

  loadTasks();
}

// ----- DASHBOARD PAGE -----

async function initDashboard() {
  const totalEl = document.getElementById("stat-total");
  const pendingEl = document.getElementById("stat-pending");
  const inProgEl = document.getElementById("stat-inprogress");
  const completedEl = document.getElementById("stat-completed");

  try {
    const tasks = await api("/api/tasks");
    const total = tasks.length;
    const pending = tasks.filter((t) => t.status === "pending").length;
    const inprog = tasks.filter((t) => t.status === "in-progress").length;
    const completed = tasks.filter((t) => t.status === "completed").length;

    totalEl.textContent = total;
    pendingEl.textContent = pending;
    inProgEl.textContent = inprog;
    completedEl.textContent = completed;
  } catch (err) {
    console.error(err);
  }
}

// ----- FEEDBACK PAGE -----

function initFeedbackPage() {
  const form = document.getElementById("feedback-form");
  const statusEl = document.getElementById("feedback-status");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    statusEl.textContent = "Sending...";
    const data = {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      message: form.message.value.trim(),
    };

    try {
      await api("/api/feedback", {
        method: "POST",
        body: JSON.stringify(data),
      });
      form.reset();
      statusEl.textContent = "Thanks! Your feedback has been saved to the database.";
    } catch (err) {
      console.error(err);
      statusEl.textContent = "Something went wrong. Please try again.";
    }
  });
}
