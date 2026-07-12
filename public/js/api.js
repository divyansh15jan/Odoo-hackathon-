/**
 * =========================================================
 *  AssetFlow - Frontend API helper
 *  OWNER (commit as): Member 1 - Backend Lead
 * =========================================================
 */
const API = {
  base: "/api",

  token() {
    return localStorage.getItem("af_token");
  },

  async request(method, path, body) {
    const res = await fetch(this.base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(this.token() ? { Authorization: `Bearer ${this.token()}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = {};
    try {
      data = await res.json();
    } catch (e) {
      /* no body */
    }
    if (!res.ok) {
      const err = new Error(data.error || "Request failed");
      err.data = data;
      err.status = res.status;
      throw err;
    }
    return data;
  },

  get(path) { return this.request("GET", path); },
  post(path, body) { return this.request("POST", path, body); },
  put(path, body) { return this.request("PUT", path, body); },
  del(path) { return this.request("DELETE", path); },
};

function showToast(message, isError) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.className = "toast" + (isError ? " error" : "");
  toast.classList.remove("hidden");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.add("hidden"), 3500);
}

function pillHTML(status) {
  const cls = String(status).replace(/\s/g, "");
  return `<span class="pill ${cls}">${status}</span>`;
}

function fmtDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleString();
}
