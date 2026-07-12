/**
 * =========================================================
 *  AssetFlow - Auth Screen Logic (Screen 1)
 *  OWNER (commit as): Member 1 - Backend Lead
 * =========================================================
 */
let CURRENT_USER = null;

function initAuthScreen() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const isLogin = btn.dataset.tab === "login";
      document.getElementById("login-form").classList.toggle("hidden", !isLogin);
      document.getElementById("signup-form").classList.toggle("hidden", isLogin);
    });
  });

  document.getElementById("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;
    const errEl = document.getElementById("login-error");
    errEl.textContent = "";
    try {
      const { token, user } = await API.post("/auth/login", { email, password });
      localStorage.setItem("af_token", token);
      CURRENT_USER = user;
      enterApp();
    } catch (err) {
      errEl.textContent = err.message;
    }
  });

  document.getElementById("signup-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("signup-name").value;
    const email = document.getElementById("signup-email").value;
    const password = document.getElementById("signup-password").value;
    const errEl = document.getElementById("signup-error");
    errEl.textContent = "";
    try {
      await API.post("/auth/signup", { name, email, password });
      showToast("Account created! Please log in.");
      document.querySelector('.tab-btn[data-tab="login"]').click();
    } catch (err) {
      errEl.textContent = err.message;
    }
  });

  document.getElementById("forgot-link").addEventListener("click", async (e) => {
    e.preventDefault();
    const email = prompt("Enter your account email:");
    if (!email) return;
    try {
      const res = await API.post("/auth/forgot-password", { email });
      alert(`Demo mode - your temporary password is: ${res.tempPassword}`);
    } catch (err) {
      alert(err.message);
    }
  });

  document.getElementById("logout-btn").addEventListener("click", () => {
    localStorage.removeItem("af_token");
    CURRENT_USER = null;
    location.reload();
  });
}

async function tryAutoLogin() {
  if (!API.token()) return false;
  try {
    const { user } = await API.get("/auth/me");
    CURRENT_USER = user;
    return true;
  } catch (e) {
    localStorage.removeItem("af_token");
    return false;
  }
}

function enterApp() {
  document.getElementById("auth-screen").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");
  document.getElementById("user-badge").innerHTML = `<b>${CURRENT_USER.name}</b><br/>${CURRENT_USER.role}`;
  if (CURRENT_USER.role !== "Admin") {
    document.querySelectorAll('[data-admin-only="1"]').forEach((el) => el.classList.add("hidden"));
  }
  navigateTo("dashboard");
}
